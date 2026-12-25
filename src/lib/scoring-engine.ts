/**
 * Switchable scoring engines (2026-12-25). Server-side router
 * foundation: the phone never needs an update to change engines.
 * Production default (Zayne, 2026-12-25): complete/full AI scan
 * (ai-gemini-full, or ai-paid-provider when the paid primary key
 * is configured). Hybrid remains one config edit away.
 *
 * Engines:
 *  - hybrid-v6        automated structure + AI soft slice
 *  - automated-v1     full automated, UNPROVED, guardrailed
 *  - ai-gemini-full   full AI judgement, Gemini free pool (prod)
 *  - ai-paid-provider full AI, paid primary key/provider
 *
 * Config source order: SCORE_ENGINE_FORCE env (instant rollback)
 * > app_settings key "scoring_engine" > SCORE_ENGINE_CONFIG env
 * JSON > defaults. Shadow engines are decided and logged here;
 * shadow execution is designed, not run, until evaluation
 * storage exists (no silent quota burn).
 */

export type EngineId =
  | "hybrid-v6"
  | "automated-v1"
  | "ai-gemini-full"
  | "ai-paid-provider";

export interface EngineConfig {
  version: number;
  /** Engine for users not in a rollout slice. */
  defaultEngine: EngineId;
  /** Percentage rollout of rolloutEngine, 0-100. */
  rolloutPercent: number;
  rolloutEngine: EngineId | null;
  /** Shadow engine decided + logged, never shown to user. */
  shadowEngine: EngineId | null;
  /** Targeting: empty = all. */
  platforms: string[];
  minAppVersion: string | null;
  cohorts: string[];
  /** Guardrail: full automated may exceed the cap only when the
   *  owner explicitly approves after held-out evaluation. */
  automatedApproved: boolean;
}

export const DEFAULT_ENGINE_CONFIG: EngineConfig = {
  version: 2,
  defaultEngine: "ai-gemini-full",
  rolloutPercent: 0,
  rolloutEngine: null,
  shadowEngine: null,
  platforms: [],
  minAppVersion: null,
  cohorts: [],
  automatedApproved: false,
};

/** Unproved automated cap: never silently production for all. */
export const AUTOMATED_UNAPPROVED_MAX_PERCENT = 5;

const ENGINE_IDS: EngineId[] = [
  "hybrid-v6",
  "automated-v1",
  "ai-gemini-full",
  "ai-paid-provider",
];

function asEngine(v: unknown): EngineId | null {
  return typeof v === "string" && (ENGINE_IDS as string[]).includes(v)
    ? (v as EngineId)
    : null;
}

export function resolveEngineConfig(raw: unknown): EngineConfig {
  const d = DEFAULT_ENGINE_CONFIG;
  if (typeof raw !== "object" || raw === null) return d;
  const r = raw as Record<string, unknown>;
  const percent =
    typeof r.rolloutPercent === "number" && Number.isFinite(r.rolloutPercent)
      ? Math.min(100, Math.max(0, r.rolloutPercent))
      : d.rolloutPercent;
  return {
    version: typeof r.version === "number" ? r.version : d.version,
    defaultEngine: asEngine(r.defaultEngine) ?? d.defaultEngine,
    rolloutPercent: percent,
    rolloutEngine: asEngine(r.rolloutEngine),
    shadowEngine: asEngine(r.shadowEngine),
    platforms: Array.isArray(r.platforms)
      ? r.platforms.filter((p): p is string => typeof p === "string")
      : [],
    minAppVersion:
      typeof r.minAppVersion === "string" ? r.minAppVersion : null,
    cohorts: Array.isArray(r.cohorts)
      ? r.cohorts.filter((c): c is string => typeof c === "string")
      : [],
    automatedApproved: r.automatedApproved === true,
  };
}

/** Stable 0-99 bucket from user id: same user, same slice. */
export function rolloutBucket(userId: string): number {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = (hash * 31 + userId.charCodeAt(i)) >>> 0;
  }
  return hash % 100;
}

function versionAtLeast(version: string | null, min: string | null): boolean {
  if (!min) return true;
  if (!version) return false;
  const a = version.split(".").map((n) => parseInt(n, 10) || 0);
  const b = min.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(a.length, b.length); i++) {
    if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) > (b[i] ?? 0);
  }
  return true;
}

export interface EngineDecision {
  engine: EngineId;
  engineVersion: number;
  shadowEngine: EngineId | null;
  bucket: number;
  inRollout: boolean;
  guardrailApplied: boolean;
  configVersion: number;
}

export function decideEngine(
  config: EngineConfig,
  input: {
    userId: string;
    platform?: string | null;
    appVersion?: string | null;
    cohort?: string | null;
    forceEngine?: string | null;
  }
): EngineDecision {
  const bucket = rolloutBucket(input.userId);
  const forced = asEngine(input.forceEngine);
  let engine: EngineId = forced ?? config.defaultEngine;
  let inRollout = false;
  let guardrailApplied = false;

  if (!forced && config.rolloutEngine) {
    const targeted =
      (config.platforms.length === 0 ||
        (input.platform != null && config.platforms.includes(input.platform))) &&
      versionAtLeast(input.appVersion ?? null, config.minAppVersion) &&
      (config.cohorts.length === 0 ||
        (input.cohort != null && config.cohorts.includes(input.cohort)));
    let percent = config.rolloutPercent;
    if (
      config.rolloutEngine === "automated-v1" &&
      !config.automatedApproved &&
      percent > AUTOMATED_UNAPPROVED_MAX_PERCENT
    ) {
      percent = AUTOMATED_UNAPPROVED_MAX_PERCENT;
      guardrailApplied = true;
    }
    if (targeted && bucket < percent) {
      engine = config.rolloutEngine;
      inRollout = true;
    }
  }

  // Guardrail: unproved automated can never be the silent
  // default for everyone. It needs explicit approval.
  if (engine === "automated-v1" && !config.automatedApproved && !inRollout) {
    engine = DEFAULT_ENGINE_CONFIG.defaultEngine;
    guardrailApplied = true;
  }

  return {
    engine,
    engineVersion: config.version,
    shadowEngine: config.shadowEngine,
    bucket,
    inRollout,
    guardrailApplied,
    configVersion: config.version,
  };
}

/** Key tier provenance: paid primary when configured, else pool. */
export function keyTierOf(
  env: Record<string, string | undefined>
): "paid-primary" | "free-pool" {
  return env.SCORE_GEMINI_API_KEY?.trim() ? "paid-primary" : "free-pool";
}

/** Which engine actually executes for a decision, given whether
 *  the paid primary key is configured and whether the winning
 *  attempt used it. Full AI on the paid key is ai-paid-provider;
 *  full AI on the free pool is ai-gemini-full. Hybrid and the
 *  (not yet executable) automated engine keep their ids. */
export function executedEngine(
  requested: EngineId,
  paidKeyConfigured: boolean,
  winningKeyIsPaid: boolean
): EngineId {
  if (requested === "ai-gemini-full" || requested === "ai-paid-provider") {
    return paidKeyConfigured && winningKeyIsPaid
      ? "ai-paid-provider"
      : "ai-gemini-full";
  }
  return requested;
}

export function isFullAiEngine(engine: EngineId): boolean {
  return engine === "ai-gemini-full" || engine === "ai-paid-provider";
}
