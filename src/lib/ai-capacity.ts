/**
 * MewMax AI capacity model — pure arithmetic, no I/O, no keys, no API calls.
 *
 * Purpose: make the free-Gemini ceiling explicit before it is hit in
 * production, and price the paid switch at the trigger point. Nothing in
 * the request path imports this yet; it is the guardrail/metrics model the
 * routes' attempt logs should be checked against (see docs/ai-capacity.md).
 *
 * Ground rules encoded here (verified 2026-12-14, see docs for sources):
 * - Gemini rate limits are PER GOOGLE CLOUD PROJECT, per model — extra
 *   keys in the same project add zero capacity.
 * - Free-tier example quotas read in AI Studio for these models:
 *   gemini-3.6-flash / gemini-3.8-flash: 5 RPM, 250k input TPM, 20 RPD.
 *   gemini-3.5-flash-lite: 10-15 RPM, 250k input TPM, 500 RPD.
 *   Google does not publish a fixed per-model free grid; the project's
 *   AI Studio rate-limit page is the source of truth, so every number
 *   below is an assumption to re-check there, not a guarantee.
 * - A quota (429) failure abandons the KEY in score-ai/plan-ai, so the
 *   escalation model on the same project is never reached for quota
 *   reasons: one project = 20 face scans/day, not 20+20.
 */

export interface ModelQuota {
  rpm: number;
  inputTpm: number;
  rpd: number;
}

export const FREE_QUOTA: Record<string, ModelQuota> = {
  "gemini-3.6-flash": { rpm: 5, inputTpm: 250_000, rpd: 20 },
  "gemini-3.8-flash": { rpm: 5, inputTpm: 250_000, rpd: 20 },
  // RPM reports conflict (10 vs 15); use the conservative end. RPD is
  // the binding constraint for every Lite lane anyway.
  "gemini-3.5-flash-lite": { rpm: 10, inputTpm: 250_000, rpd: 500 },
};

/** Fraction of nominal RPD treated as safely usable. The rest is reserve
 *  for bursts, dead keys, shared-pool neighbours and quota surprises. */
export const USABLE_FRACTION = 0.7;

export interface Lane {
  /** Route / surface name. */
  name: string;
  /** Env pool the route draws from (isolation boundary). */
  pool: "GEMINI_API_KEYS" | "MEAL_GEMINI_API_KEYS" | "SUPPORT_GEMINI_API_KEYS";
  /** Lead model; fallback models are not counted as extra daily capacity
   *  because quota failures abandon the key before escalation. */
  model: string;
  /** Gemini attempts burned per successful user action, including
   *  hedges, retries and validation re-rolls. >1 is the hidden tax. */
  attemptsPerSuccess: number;
  /** Estimated input tokens per attempt (prompt text at ~4 chars/token
   *  measured from the route source + 258 tokens per 768px image tile). */
  inputTokens: number;
  /** Estimated output tokens per attempt, thinking included. */
  outputTokens: number;
  /** Per-user daily cap in code, or null when there is none. */
  perUserDailyCap: number | null;
}

export const LANES: Lane[] = [
  {
    name: "face scan (/api/score-ai)",
    pool: "GEMINI_API_KEYS",
    model: "gemini-3.6-flash",
    attemptsPerSuccess: 1.15,
    inputTokens: 5_000, // ~4.4k prompt + front/side image tiles
    outputTokens: 800,
    perUserDailyCap: null, // auth only — the main abuse leak
  },
  {
    name: "premium plan (/api/plan, 5 parallel jobs)",
    pool: "GEMINI_API_KEYS",
    model: "gemini-3.8-flash",
    attemptsPerSuccess: 6, // 5 jobs x 1.2 (re-rolls; background retry can double it)
    inputTokens: 5_000,
    outputTokens: 3_000,
    perUserDailyCap: null,
  },
  {
    name: "weekly tasks (/api/plan-ai)",
    pool: "GEMINI_API_KEYS",
    model: "gemini-3.6-flash",
    attemptsPerSuccess: 1.2, // includes the native client's one retry
    inputTokens: 4_000,
    outputTokens: 3_000,
    perUserDailyCap: null,
  },
  {
    name: "daily tasks (/api/plan-ai mode=daily)",
    pool: "GEMINI_API_KEYS",
    model: "gemini-3.5-flash-lite",
    attemptsPerSuccess: 1.2,
    inputTokens: 4_000,
    outputTokens: 2_200,
    perUserDailyCap: null, // client cache only; server does not enforce 1/day
  },
  {
    name: "web coach (/api/coach, hedged x2)",
    pool: "GEMINI_API_KEYS",
    model: "gemini-3.5-flash-lite",
    attemptsPerSuccess: 2, // two parallel attempts, loser cancelled but counted
    inputTokens: 6_000,
    outputTokens: 400,
    perUserDailyCap: 40,
  },
  {
    name: "meal photo (/api/meal-ai)",
    // Dedicated meal pool when set; until then exactly one borrowed
    // main-pool key, so effective meal capacity is one project
    // (~13 photos/day) regardless of main pool size.
    pool: "MEAL_GEMINI_API_KEYS",
    model: "gemini-3.8-flash",
    attemptsPerSuccess: 1.1,
    inputTokens: 1_500,
    outputTokens: 500,
    perUserDailyCap: 6,
  },
  {
    name: "native coach + support (/api/support)",
    pool: "SUPPORT_GEMINI_API_KEYS",
    model: "gemini-3.5-flash-lite",
    attemptsPerSuccess: 1.1,
    inputTokens: 9_000, // large system prompt + history + account context
    outputTokens: 400,
    perUserDailyCap: 40, // coach mode; public support is 60/day per IP (in-memory)
  },
];

/** Successful user actions one free project sustains per day on a lane,
 *  after reserve and attempt tax. This is the real per-project capacity. */
export function effectivePerProjectPerDay(lane: Lane): number {
  const quota = FREE_QUOTA[lane.model];
  return (quota.rpd * USABLE_FRACTION) / lane.attemptsPerSuccess;
}

/** Projects needed for a daily volume on one lane, rounded up. Lanes that
 *  share a pool AND a model must be summed before calling this — see
 *  projectsForPoolModel. */
export function projectsNeeded(lane: Lane, actionsPerDay: number): number {
  if (actionsPerDay <= 0) return 0;
  return Math.ceil(actionsPerDay / effectivePerProjectPerDay(lane));
}

/** Burst ceiling: successful actions per minute one project allows,
 *  min(RPM, TPM/inputTokens), after the attempt tax. */
export function burstPerMinutePerProject(lane: Lane): number {
  const quota = FREE_QUOTA[lane.model];
  const byRpm = quota.rpm;
  const byTpm = quota.inputTpm / lane.inputTokens;
  return Math.min(byRpm, byTpm) / lane.attemptsPerSuccess;
}

export interface Scenario {
  name: string;
  scansPerDay: number;
  proDau: number;
  /** New premium plans generated per day (subset of scans converting). */
  newPlansPerDay: number;
  mealsPerProPerDay: number;
  coachMsgsPerProPerDay: number;
  supportMsgsPerDay: number;
}

export const SCENARIOS: Scenario[] = [
  { name: "S1 early", scansPerDay: 50, proDau: 10, newPlansPerDay: 5, mealsPerProPerDay: 2, coachMsgsPerProPerDay: 5, supportMsgsPerDay: 20 },
  { name: "S2 traction", scansPerDay: 200, proDau: 50, newPlansPerDay: 20, mealsPerProPerDay: 2, coachMsgsPerProPerDay: 5, supportMsgsPerDay: 50 },
  { name: "S3 serious", scansPerDay: 1_000, proDau: 250, newPlansPerDay: 100, mealsPerProPerDay: 2, coachMsgsPerProPerDay: 5, supportMsgsPerDay: 200 },
  { name: "S4 scale", scansPerDay: 5_000, proDau: 1_000, newPlansPerDay: 500, mealsPerProPerDay: 2, coachMsgsPerProPerDay: 5, supportMsgsPerDay: 1_000 },
];

/** Daily Gemini attempts a scenario burns, keyed by `${pool}|${model}` —
 *  the unit quota is actually charged in. Weekly tasks are assumed to
 *  ride along with each new plan; daily tasks run once per Pro DAU. */
export function scenarioAttempts(s: Scenario): Record<string, number> {
  const byLane = new Map(LANES.map((l) => [l.name, l]));
  const volume: Record<string, number> = {
    "face scan (/api/score-ai)": s.scansPerDay,
    "premium plan (/api/plan, 5 parallel jobs)": s.newPlansPerDay,
    "weekly tasks (/api/plan-ai)": s.newPlansPerDay,
    "daily tasks (/api/plan-ai mode=daily)": s.proDau,
    "web coach (/api/coach, hedged x2)": 0, // native coach is the live surface
    "meal photo (/api/meal-ai)": s.proDau * s.mealsPerProPerDay,
    "native coach + support (/api/support)":
      s.proDau * s.coachMsgsPerProPerDay + s.supportMsgsPerDay,
  };
  const out: Record<string, number> = {};
  for (const [name, actions] of Object.entries(volume)) {
    const lane = byLane.get(name)!;
    const key = `${lane.pool}|${lane.model}`;
    out[key] = (out[key] ?? 0) + actions * lane.attemptsPerSuccess;
  }
  return out;
}

/** Free projects needed per pool|model bucket for a scenario. Buckets in
 *  the same pool are NOT additive: one project carries a separate quota
 *  bucket per model, so a pool needs max(bucket), not sum(bucket). */
export function scenarioProjects(s: Scenario): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, attempts] of Object.entries(scenarioAttempts(s))) {
    const model = key.split("|")[1];
    out[key] = Math.ceil(attempts / (FREE_QUOTA[model].rpd * USABLE_FRACTION));
  }
  return out;
}

/** Distinct free projects per pool (max across its model buckets). */
export function scenarioPoolProjects(s: Scenario): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [key, n] of Object.entries(scenarioProjects(s))) {
    const pool = key.split("|")[0];
    out[pool] = Math.max(out[pool] ?? 0, n);
  }
  return out;
}

/** Paid list prices, USD per 1M tokens. Flash doubles 2027-01-01. */
export const PAID_PRICES: Record<
  string,
  { dec2026: { input: number; output: number }; jan2027: { input: number; output: number } }
> = {
  "gemini-3.6-flash": { dec2026: { input: 0.75, output: 3.75 }, jan2027: { input: 1.5, output: 7.5 } },
  "gemini-3.8-flash": { dec2026: { input: 0.75, output: 3.75 }, jan2027: { input: 1.5, output: 7.5 } },
  "gemini-3.5-flash-lite": { dec2026: { input: 0.3, output: 2.5 }, jan2027: { input: 0.3, output: 2.5 } },
};

/** OpenAI comparison points (Dec 2026 list, per 1M). Not drop-in for
 *  scoring: the PSL calibration is frozen to Gemini Flash behaviour. */
export const OPENAI_PRICES: Record<string, { input: number; output: number }> = {
  "gpt-6-luna": { input: 0.1, output: 0.5 },
  "gpt-6.1-terra": { input: 1.0, output: 5.0 },
  "gpt-6.2-sol": { input: 2.0, output: 10.0 },
};

/** Paid cost of one successful user action on a lane (attempt tax included). */
export function paidCostPerAction(
  lane: Lane,
  when: "dec2026" | "jan2027" = "jan2027"
): number {
  const price = PAID_PRICES[lane.model][when];
  const perAttempt =
    (lane.inputTokens * price.input + lane.outputTokens * price.output) / 1_000_000;
  return perAttempt * lane.attemptsPerSuccess;
}

/** Paid monthly bill for a scenario if every lane moved to paid Gemini. */
export function scenarioPaidMonthly(s: Scenario, when: "dec2026" | "jan2027" = "jan2027"): number {
  const byLane = new Map(LANES.map((l) => [l.name, l]));
  const volume: Record<string, number> = {
    "face scan (/api/score-ai)": s.scansPerDay,
    "premium plan (/api/plan, 5 parallel jobs)": s.newPlansPerDay,
    "weekly tasks (/api/plan-ai)": s.newPlansPerDay,
    "daily tasks (/api/plan-ai mode=daily)": s.proDau,
    "meal photo (/api/meal-ai)": s.proDau * s.mealsPerProPerDay,
    "native coach + support (/api/support)":
      s.proDau * s.coachMsgsPerProPerDay + s.supportMsgsPerDay,
  };
  let daily = 0;
  for (const [name, actions] of Object.entries(volume)) {
    daily += actions * paidCostPerAction(byLane.get(name)!, when);
  }
  return daily * 30;
}

/**
 * Paid-switch triggers. Any ONE firing means: link billing to ONE project
 * (Tier 1: ~1,000 RPM / 10,000 RPD Flash, 4,000 RPM / 150,000 RPD Lite,
 * $250/mo billing cap, $10 per rolling 10 min) and stop adding free
 * projects. Privacy is a trigger on its own: free-tier inputs may be used
 * to improve Google products and read by human reviewers, which
 * contradicts the published privacy page ("never used to train models").
 */
export const PAID_SWITCH_TRIGGERS = [
  "privacy: any real customer face photo / coach log on free tier (terms conflict)",
  "sustained use above 70% of effective capacity for 3 consecutive days",
  "quota-caused scan failures above 2% of scan attempts in a day",
  "more than 10 free projects in any one pool (ops + circumvention risk)",
  "a launch/marketing spike forecast above 2x current daily scans",
  "first serious paying cohort (decision: keep free until then)",
] as const;
