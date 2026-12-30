/**
 * Server-side AI routing switch (2026-12-30).
 *
 * Source order: OPENROUTER_DISABLED env kill switch (checked in
 * the OpenRouter client, always wins) > app_settings key
 * "ai_routing" > defaults (Qwen4 primary for paid Coach, plan,
 * meal; Luna fallback; Gemini behind; Max Gemini primary with
 * Qwen3.7 fallback). Mirrors the scoring_engine
 * pattern: short timeout, fail soft to defaults, 30s in-memory
 * cache so Coach time-to-first-token does not pay a database
 * round trip per message. Admin edits land within the cache TTL.
 *
 * app_settings is anon-readable: routing only, never keys.
 */

import { serviceClient } from "./admin-api.ts";
import {
  DEFAULT_AI_ROUTING,
  openRouterJobKey,
  openRouterKillSwitch,
  resolveAiRouting,
  type AiRoutingConfig,
  type OpenRouterJob,
} from "./openrouter.ts";

let cache: { at: number; config: AiRoutingConfig } | null = null;
const CACHE_TTL_MS = 30_000;

export function clearAiRoutingCache(): void {
  cache = null;
}

async function loadAiRouting(): Promise<AiRoutingConfig> {
  if (cache && Date.now() - cache.at < CACHE_TTL_MS) return cache.config;
  let config: AiRoutingConfig = { ...DEFAULT_AI_ROUTING };
  try {
    const admin = serviceClient();
    if (admin) {
      const read = admin
        .from("app_settings")
        .select("value")
        .eq("key", "ai_routing")
        .maybeSingle();
      const { data } = await Promise.race([
        read,
        new Promise<{ data: null }>((resolve) =>
          setTimeout(() => resolve({ data: null }), 1_500)
        ),
      ]);
      if (data?.value) config = resolveAiRouting(data.value);
    }
  } catch {
    // Fail soft to defaults; Gemini remains behind every lane.
  }
  cache = { at: Date.now(), config };
  return config;
}

/**
 * Routing for one lane. When no OpenRouter key exists for the
 * lane or the fallback, or the kill switch is on, returns
 * defaults immediately without touching the database, so an
 * unconfigured deploy behaves exactly as before.
 */
export async function aiRoutingForLane(
  job: Exclude<OpenRouterJob, "fallback">
): Promise<AiRoutingConfig> {
  if (openRouterKillSwitch()) return { ...DEFAULT_AI_ROUTING, enabled: false };
  const fallbackKeyJob = job === "max" ? "max" : "fallback";
  if (!openRouterJobKey(job) && !openRouterJobKey(fallbackKeyJob)) {
    return { ...DEFAULT_AI_ROUTING, enabled: false };
  }
  return loadAiRouting();
}
