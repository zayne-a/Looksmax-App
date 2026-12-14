/**
 * Vision provider routing policy + cost model (2026-12-14).
 *
 * PURE POLICY ONLY — nothing imports this yet, so adding it changes
 * no behaviour. It exists so the meal/face routes can be wired to a
 * paid provider later behind one tested decision point instead of
 * ad-hoc env checks in each route.
 *
 * Rules encoded here:
 *  - Default is always today's Gemini Flash path. OpenAI is opt-in
 *    via an explicit preference AND a configured key.
 *  - Face soft-slice NEVER routes to OpenAI unless a caller passes
 *    `openAiFacePolicyCleared: true`. OpenAI's usage policy (eff.
 *    2026-11-20) bars "evaluation or classification of individuals
 *    based on their ... personal traits, or biometric data" — a PSL
 *    soft read sits squarely in that wording until OpenAI clears
 *    this exact use in writing. Meal/label photos have no such bar.
 *  - Fallback is for transient failures only (429/5xx/timeout/bad
 *    JSON). Auth/policy/bad-request failures never fall through to
 *    a second paid provider — that would spend money to repeat a
 *    deterministic failure and can mask a policy refusal.
 *  - Cache keys include task + model + prompt version, so a model
 *    or prompt change can never serve a stale-provider answer.
 *
 * Rates: official list prices checked 2026-12-14, USD per 1M tokens,
 * Standard tier, short context. Gemini 3.6 Flash paid doubles
 * 2027-01-01 ($0.75/$3.75 -> $1.50/$7.50); the table carries the
 * 2026 rate and the date so a stale table is visible, not silent.
 */

export type VisionTask = "meal" | "label" | "face_soft";

export type VisionProviderId =
  | "gemini-3.6-flash"
  | "gpt-6-luna"
  | "gpt-6.1-terra"
  | "gpt-6.2-sol";

export interface VisionRate {
  inputPer1M: number;
  cachedInputPer1M: number;
  outputPer1M: number;
}

export const VISION_RATES_CHECKED = "2026-12-14";

export const VISION_RATES: Record<VisionProviderId, VisionRate> = {
  // Paid tier. Free tier is $0 within per-project rate limits, but
  // free-tier content may be used to improve Google products and
  // human-reviewed, and EEA/CH/UK API clients must use Paid.
  "gemini-3.6-flash": { inputPer1M: 0.75, cachedInputPer1M: 0.075, outputPer1M: 3.75 },
  "gpt-6-luna": { inputPer1M: 0.1, cachedInputPer1M: 0.01, outputPer1M: 0.5 },
  "gpt-6.1-terra": { inputPer1M: 1.0, cachedInputPer1M: 0.05, outputPer1M: 5.0 },
  "gpt-6.2-sol": { inputPer1M: 2.0, cachedInputPer1M: 0.1, outputPer1M: 10.0 },
};

export interface VisionUsage {
  inputTokens: number;
  cachedInputTokens?: number;
  /** Visible output + reasoning tokens (both bill at output rate). */
  outputTokens: number;
}

/** Exact list-price cost of one call, in USD. */
export function estimateVisionCostUsd(
  provider: VisionProviderId,
  usage: VisionUsage
): number {
  const rate = VISION_RATES[provider];
  const cached = Math.min(usage.cachedInputTokens ?? 0, usage.inputTokens);
  const uncached = usage.inputTokens - cached;
  return (
    (uncached * rate.inputPer1M +
      cached * rate.cachedInputPer1M +
      usage.outputTokens * rate.outputPer1M) /
    1_000_000
  );
}

export interface VisionRouteInput {
  task: VisionTask;
  /** Operator preference, e.g. from MEAL_VISION_PROVIDER. */
  preference?: string | null;
  openAiConfigured: boolean;
  /** Written OpenAI clearance for face evaluation. Default false. */
  openAiFacePolicyCleared?: boolean;
}

export interface VisionRoutePlan {
  /** Providers to try, in order. Never empty. */
  providers: VisionProviderId[];
  /** Hard cap on paid attempts for one user request. */
  maxAttempts: number;
  reason: string;
}

const OPENAI_BY_PREFERENCE: Record<string, VisionProviderId> = {
  openai_luna: "gpt-6-luna",
  openai_terra: "gpt-6.1-terra",
  openai_sol: "gpt-6.2-sol",
};

/**
 * Decide the provider chain for one vision request.
 * Meal/label: opt-in OpenAI primary with Gemini fallback.
 * Face: Gemini only until policy clearance, then Terra primary
 * with Gemini fallback (never Luna — the soft slice is the score,
 * and a cheapest-tier model lottery is exactly what the Flash-only
 * rule exists to prevent; Luna may still be benchmarked offline).
 */
export function planVisionRoute(input: VisionRouteInput): VisionRoutePlan {
  const geminiOnly = (reason: string): VisionRoutePlan => ({
    providers: ["gemini-3.6-flash"],
    maxAttempts: 1,
    reason,
  });

  if (input.task === "face_soft") {
    if (!input.openAiFacePolicyCleared) {
      return geminiOnly("face: OpenAI blocked pending written policy clearance");
    }
    if (!input.openAiConfigured) return geminiOnly("face: no OpenAI key configured");
    return {
      providers: ["gpt-6.1-terra", "gemini-3.6-flash"],
      maxAttempts: 2,
      reason: "face: policy-cleared Terra primary, Gemini fallback",
    };
  }

  const preferred = input.preference
    ? OPENAI_BY_PREFERENCE[input.preference]
    : undefined;
  if (!preferred) return geminiOnly("meal/label: default Gemini path");
  if (!input.openAiConfigured) {
    return geminiOnly("meal/label: OpenAI preferred but no key configured");
  }
  return {
    providers: [preferred, "gemini-3.6-flash"],
    maxAttempts: 2,
    reason: `meal/label: ${preferred} primary, Gemini fallback`,
  };
}

export type VisionFailureKind =
  | "rate_limited"
  | "server_error"
  | "timeout"
  | "invalid_json"
  | "auth"
  | "policy_refusal"
  | "bad_request";

/** Only transient failures may spend money on a second provider. */
export function mayFallbackAfter(kind: VisionFailureKind): boolean {
  return (
    kind === "rate_limited" ||
    kind === "server_error" ||
    kind === "timeout" ||
    kind === "invalid_json"
  );
}

/**
 * Result-cache key. Model + prompt version are part of the key:
 * the same photo re-scored after a model/prompt change is a new
 * question and must not replay the old provider's answer.
 */
export function visionCacheKey(parts: {
  userId: string;
  task: VisionTask;
  photoHash: string;
  provider: VisionProviderId;
  promptVersion: string;
}): string {
  return [
    parts.userId,
    parts.task,
    parts.photoHash,
    parts.provider,
    parts.promptVersion,
  ].join(":");
}

/** Monthly per-user spend guard for paid vision, in USD. */
export function withinMonthlyBudget(
  spentUsdThisMonth: number,
  nextCallEstimateUsd: number,
  capUsd: number
): boolean {
  return spentUsdThisMonth + nextCallEstimateUsd <= capUsd;
}
