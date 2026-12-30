/**
 * OpenRouter lane client (2026-12-30, Zayne approved).
 *
 * Qwen4-35B-A3B is the single primary model for paid Coach,
 * plan and meal. GPT-6 Luna is the quality fallback. Gemini
 * stays behind both in those routes. Max support is free Gemini
 * primary with cheapest Qwen3.7 Flash as OpenRouter fallback.
 * Face scan never uses this module.
 *
 * Hard rules enforced here:
 * - Separate capped API key per job (coach / plan / meal /
 *   fallback). No shared-key fallback: a missing job key disables
 *   that job's OpenRouter path and the route falls to Gemini.
 * - Provider pinning: only reviewed provider slugs, in order,
 *   allow_fallbacks false, data_collection deny, zdr true (unless
 *   routing explicitly relaxes it), require_parameters true.
 * - Reasoning off (effort none, excluded from the response) for
 *   latency and repeatability.
 * - Every attempt logs one structured line: job, model, provider
 *   allowlist, provider returned, status, latency, token counts
 *   and estimated cost. Prompts, photos, memory and keys are
 *   never logged.
 * - OPENROUTER_DISABLED is the env kill switch. Absent keys mean
 *   disabled, so deploying before the account is funded cannot
 *   break production.
 *
 * Provider review (2026-12-30, OpenRouter endpoints + ZDR list):
 * - qwen/qwen4-35b-a3b on featherless/bf16 (bf16, structured
 *   outputs, ZDR endpoint, safety_retention false), then
 *   modal/fp8 and primeintellect/fp8 (fp8, structured outputs,
 *   ZDR endpoints, safety_retention false). Cheaper or unstable
 *   hosts (venice, darkbloom, deepinfra fp4, coreweave with poor
 *   uptime in the snapshot) are deliberately not allowlisted.
 * - openai/gpt-6-luna on openai (structured outputs; the ZDR
 *   list carries it with safety_retention true, so the account
 *   privacy setting must allow safety retention for OpenAI or
 *   Luna fails closed to Gemini).
 * - qwen/qwen3.7-flash on alibaba stays configurable for a later
 *   switch, but it has no ZDR endpoint (Alibaba retains 30 days,
 *   no training), so with requireZdr on it fails closed.
 */

export type OpenRouterJob = "coach" | "plan" | "meal" | "max" | "fallback";
export type OpenRouterModelChoice = "qwen4" | "qwen37" | "luna";
export type AiLaneChoice = "openrouter" | "gemini";

export interface AiRoutingConfig {
  version: number;
  enabled: boolean;
  coach: AiLaneChoice;
  plan: AiLaneChoice;
  meal: AiLaneChoice;
  coachModel: OpenRouterModelChoice;
  planModel: OpenRouterModelChoice;
  mealModel: OpenRouterModelChoice;
  /** Max stays Gemini primary; this only gates its fallback. */
  maxFallback: boolean;
  maxModel: OpenRouterModelChoice;
  lunaFallback: boolean;
  requireZdr: boolean;
}

export const DEFAULT_AI_ROUTING: AiRoutingConfig = {
  version: 1,
  enabled: true,
  coach: "openrouter",
  plan: "openrouter",
  meal: "openrouter",
  coachModel: "qwen4",
  planModel: "qwen4",
  mealModel: "qwen4",
  maxFallback: true,
  maxModel: "qwen37",
  lunaFallback: true,
  requireZdr: true,
};

const MODEL_CHOICES: OpenRouterModelChoice[] = ["qwen4", "qwen37", "luna"];

function asModelChoice(v: unknown): OpenRouterModelChoice | null {
  return typeof v === "string" &&
    (MODEL_CHOICES as string[]).includes(v)
    ? (v as OpenRouterModelChoice)
    : null;
}

function asLaneChoice(v: unknown): AiLaneChoice | null {
  return v === "openrouter" || v === "gemini" ? v : null;
}

/** Pure validator for the app_settings "ai_routing" row. Anything
 *  malformed falls back to defaults field by field. The row is
 *  anon-readable, so it carries routing only, never keys. */
export function resolveAiRouting(raw: unknown): AiRoutingConfig {
  const d = DEFAULT_AI_ROUTING;
  if (typeof raw !== "object" || raw === null) return { ...d };
  const r = raw as Record<string, unknown>;
  return {
    version: typeof r.version === "number" ? r.version : d.version,
    enabled: r.enabled !== false,
    coach: asLaneChoice(r.coach) ?? d.coach,
    plan: asLaneChoice(r.plan) ?? d.plan,
    meal: asLaneChoice(r.meal) ?? d.meal,
    coachModel: asModelChoice(r.coachModel) ?? d.coachModel,
    planModel: asModelChoice(r.planModel) ?? d.planModel,
    mealModel: asModelChoice(r.mealModel) ?? d.mealModel,
    maxFallback: r.maxFallback !== false,
    maxModel: asModelChoice(r.maxModel) ?? d.maxModel,
    lunaFallback: r.lunaFallback !== false,
    requireZdr: r.requireZdr !== false,
  };
}

export const OPENROUTER_MODELS: Record<
  OpenRouterModelChoice,
  {
    id: string;
    providers: string[];
    providerEnv: string;
    /** USD per 1M tokens, list price of the lead allowlisted
     *  provider, for estimated-cost logging only. */
    promptPerM: number;
    completionPerM: number;
    structuredOutputs: boolean;
    supportsTemperature: boolean;
  }
> = {
  qwen4: {
    id: "qwen/qwen4-35b-a3b",
    providers: ["featherless/bf16", "modal/fp8", "primeintellect/fp8"],
    providerEnv: "OPENROUTER_QWEN4_PROVIDERS",
    promptPerM: 0.045,
    completionPerM: 0.27,
    structuredOutputs: true,
    supportsTemperature: true,
  },
  qwen37: {
    id: "qwen/qwen3.7-flash",
    providers: ["alibaba"],
    providerEnv: "OPENROUTER_QWEN37_PROVIDERS",
    promptPerM: 0.03,
    completionPerM: 0.13,
    structuredOutputs: false,
    supportsTemperature: true,
  },
  luna: {
    id: "openai/gpt-6-luna",
    providers: ["openai"],
    providerEnv: "OPENROUTER_LUNA_PROVIDERS",
    promptPerM: 0.1,
    completionPerM: 0.5,
    structuredOutputs: true,
    // The OpenAI endpoint's supported-parameter list has no
    // temperature; sending it with require_parameters would
    // exclude the pinned endpoint.
    supportsTemperature: false,
  },
};

const JOB_KEY_ENV: Record<OpenRouterJob, string> = {
  coach: "OPENROUTER_COACH_API_KEY",
  plan: "OPENROUTER_PLAN_API_KEY",
  meal: "OPENROUTER_MEAL_API_KEY",
  max: "OPENROUTER_MAX_API_KEY",
  fallback: "OPENROUTER_FALLBACK_API_KEY",
};

const JOB_MODEL_ENV: Record<string, string> = {
  coach: "OPENROUTER_COACH_MODEL",
  plan: "OPENROUTER_PLAN_MODEL",
  meal: "OPENROUTER_MEAL_MODEL",
  max: "OPENROUTER_MAX_MODEL",
};

export type EnvLike = Record<string, string | undefined>;

function envFlag(env: EnvLike, name: string): boolean | null {
  const v = env[name]?.trim().toLowerCase();
  if (v === undefined || v === "") return null;
  return v === "1" || v === "true" || v === "yes" || v === "on";
}

export function openRouterKillSwitch(env: EnvLike = process.env): boolean {
  return envFlag(env, "OPENROUTER_DISABLED") === true;
}

export function openRouterJobKey(
  job: OpenRouterJob,
  env: EnvLike = process.env
): string | null {
  const key = env[JOB_KEY_ENV[job]]?.trim();
  return key ? key : null;
}

/** True when this lane could serve via OpenRouter at all: routing
 *  on, kill switch off, and the job key or the fallback key set. */
export function openRouterLaneConfigured(
  job: Exclude<OpenRouterJob, "fallback">,
  routing: AiRoutingConfig = DEFAULT_AI_ROUTING,
  env: EnvLike = process.env
): boolean {
  if (!routing.enabled) return false;
  if (job === "max" ? !routing.maxFallback : routing[job] !== "openrouter") {
    return false;
  }
  if (openRouterKillSwitch(env)) return false;
  return Boolean(openRouterJobKey(job, env) || openRouterJobKey("fallback", env));
}

export function modelChoiceForJob(
  job: Exclude<OpenRouterJob, "fallback">,
  routing: AiRoutingConfig,
  env: EnvLike = process.env
): OpenRouterModelChoice {
  const fromEnv = asModelChoice(env[JOB_MODEL_ENV[job]]?.trim());
  if (fromEnv) return fromEnv;
  return job === "coach"
    ? routing.coachModel
    : job === "plan"
      ? routing.planModel
      : job === "meal"
        ? routing.mealModel
        : routing.maxModel;
}

export function providersForModel(
  choice: OpenRouterModelChoice,
  env: EnvLike = process.env
): string[] {
  const spec = OPENROUTER_MODELS[choice];
  const override = env[spec.providerEnv]
    ?.split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  return override && override.length > 0 ? override : [...spec.providers];
}

function requireZdr(routing: AiRoutingConfig, env: EnvLike): boolean {
  const fromEnv = envFlag(env, "OPENROUTER_REQUIRE_ZDR");
  return fromEnv !== null ? fromEnv : routing.requireZdr;
}

// ---------- Daily guard + circuit breaker (per instance) ----------
// Best-effort brakes inside one warm instance. The hard brakes
// are the per-key credit caps on the OpenRouter account and the
// existing per-user caps in each route.

interface GuardState {
  day: string;
  attempts: number;
  estimatedSpendUsd: number;
}

let guard: GuardState = { day: "", attempts: 0, estimatedSpendUsd: 0 };
const circuit = new Map<string, { failures: number; openUntil: number }>();

export function resetOpenRouterGuardsForTests(): void {
  guard = { day: "", attempts: 0, estimatedSpendUsd: 0 };
  circuit.clear();
  activeCalls = 0;
  callWaiters.length = 0;
}

function guardDay(now: number): string {
  // IST day, matching the weekly-plan convention.
  return new Date(now + 5.5 * 3600 * 1000).toISOString().slice(0, 10);
}

function guardAllows(env: EnvLike, now: number): boolean {
  const day = guardDay(now);
  if (guard.day !== day) {
    guard = { day, attempts: 0, estimatedSpendUsd: 0 };
  }
  const attemptCap = Number(env.OPENROUTER_DAILY_ATTEMPT_CAP) || 20_000;
  const spendCap = Number(env.OPENROUTER_DAILY_SPEND_CAP_USD) || 50;
  return guard.attempts < attemptCap && guard.estimatedSpendUsd < spendCap;
}

function guardRecord(costUsd: number): void {
  guard.attempts += 1;
  guard.estimatedSpendUsd += Math.max(0, costUsd);
}

function circuitOpen(id: string, now: number): boolean {
  const entry = circuit.get(id);
  return Boolean(entry && entry.openUntil > now);
}

function circuitRecord(id: string, ok: boolean, now: number): void {
  if (ok) {
    circuit.delete(id);
    return;
  }
  const entry = circuit.get(id) ?? { failures: 0, openUntil: 0 };
  entry.failures += 1;
  if (entry.failures >= 3) {
    entry.openUntil = now + 60_000;
    entry.failures = 0;
  }
  circuit.set(id, entry);
}

// Concurrency cap so the premium plan's parallel part jobs do
// not stampede one provider. Queueing is bounded by deadlines.
let activeCalls = 0;
const callWaiters: (() => void)[] = [];
const MAX_CONCURRENT = 6;

async function acquireSlot(deadline: number | undefined): Promise<boolean> {
  if (activeCalls < MAX_CONCURRENT) {
    activeCalls += 1;
    return true;
  }
  const waited = await Promise.race([
    new Promise<boolean>((resolve) =>
      callWaiters.push(() => resolve(true))
    ),
    new Promise<boolean>((resolve) =>
      setTimeout(
        () => resolve(false),
        Math.max(0, (deadline ?? Date.now() + 10_000) - Date.now())
      )
    ),
  ]);
  if (waited) activeCalls += 1;
  return waited;
}

function releaseSlot(): void {
  activeCalls = Math.max(0, activeCalls - 1);
  const next = callWaiters.shift();
  if (next) next();
}

// ---------- Request building ----------

export type OpenRouterContentPart =
  | { type: "text"; text: string }
  | { type: "image_url"; image_url: { url: string } };

export interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string | OpenRouterContentPart[];
}

export interface OpenRouterJsonSchema {
  name: string;
  schema: Record<string, unknown>;
}

export interface OpenRouterCallOpts {
  job: OpenRouterJob;
  model: OpenRouterModelChoice;
  system: string;
  messages: OpenRouterMessage[];
  json?: boolean;
  jsonSchema?: OpenRouterJsonSchema;
  temperature?: number;
  maxTokens: number;
  timeoutMs: number;
  deadline?: number;
  seed?: number;
  routing?: AiRoutingConfig;
  env?: EnvLike;
  fetchFn?: typeof fetch;
  signal?: AbortSignal;
}

export function buildOpenRouterBody(
  opts: OpenRouterCallOpts,
  stream: boolean
): Record<string, unknown> {
  const env = opts.env ?? process.env;
  const routing = opts.routing ?? DEFAULT_AI_ROUTING;
  const spec = OPENROUTER_MODELS[opts.model];
  const providers = providersForModel(opts.model, env);
  const body: Record<string, unknown> = {
    model: spec.id,
    messages: [
      { role: "system", content: opts.system },
      ...opts.messages,
    ],
    max_tokens: opts.maxTokens,
    stream,
    // Qwen3.7 has no verified effort list; enabled false is the
    // documented disable for non-mandatory reasoning models.
    reasoning:
      opts.model === "qwen37"
        ? { enabled: false, exclude: true }
        : { effort: "none", exclude: true },
    provider: {
      only: providers,
      order: providers,
      allow_fallbacks: false,
      require_parameters: true,
      // Alibaba retains 30 days, so data_collection deny would
      // leave Qwen3.7 with no eligible endpoint. Paid Qwen4 and
      // Luna attempts keep the deny filter.
      ...(opts.model === "qwen37"
        ? {}
        : { data_collection: "deny" }),
      zdr: requireZdr(routing, env),
    },
  };
  if (opts.model === "luna") {
    // Pin standard tier so flex or fast endpoints can never
    // match the base openai slug.
    body.service_tier = "default";
  }
  if (opts.temperature !== undefined && spec.supportsTemperature) {
    body.temperature = opts.temperature;
  }
  if (opts.seed !== undefined) body.seed = opts.seed;
  if (opts.jsonSchema && spec.structuredOutputs) {
    body.response_format = {
      type: "json_schema",
      json_schema: {
        name: opts.jsonSchema.name,
        strict: true,
        schema: opts.jsonSchema.schema,
      },
    };
  } else if (opts.json || opts.jsonSchema) {
    body.response_format = { type: "json_object" };
  }
  return body;
}

interface UsageShape {
  prompt_tokens?: number;
  completion_tokens?: number;
  total_tokens?: number;
  cost?: number;
  prompt_tokens_details?: { cached_tokens?: number };
}

function estimateCostUsd(
  choice: OpenRouterModelChoice,
  usage: UsageShape | undefined
): number {
  if (typeof usage?.cost === "number" && Number.isFinite(usage.cost)) {
    return usage.cost;
  }
  const spec = OPENROUTER_MODELS[choice];
  const prompt = usage?.prompt_tokens ?? 0;
  const completion = usage?.completion_tokens ?? 0;
  return (
    (prompt * spec.promptPerM + completion * spec.completionPerM) / 1_000_000
  );
}

function logAttempt(fields: Record<string, unknown>): void {
  console.info(JSON.stringify({ event: "openrouter_attempt", ...fields }));
}

export interface OpenRouterResult {
  text: string;
  model: string;
  modelChoice: OpenRouterModelChoice;
  provider: string | null;
  providers: string[];
  promptTokens: number | null;
  completionTokens: number | null;
  estimatedCostUsd: number;
  latencyMs: number;
}

function preflight(
  opts: OpenRouterCallOpts
): { key: string; providers: string[] } | null {
  const env = opts.env ?? process.env;
  const routing = opts.routing ?? DEFAULT_AI_ROUTING;
  if (!routing.enabled || openRouterKillSwitch(env)) return null;
  if (
    opts.job !== "fallback" &&
    (opts.job === "max"
      ? !routing.maxFallback
      : routing[opts.job] !== "openrouter")
  ) {
    return null;
  }
  const key = openRouterJobKey(opts.job, env);
  if (!key) return null;
  const providers = providersForModel(opts.model, env);
  if (providers.length === 0) return null;
  if (!guardAllows(env, Date.now())) return null;
  if (circuitOpen(`${opts.job}:${opts.model}`, Date.now())) return null;
  return { key, providers };
}

function headers(key: string): Record<string, string> {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${key}`,
    "HTTP-Referer": "https://mewmax.xyz",
    "X-Title": "MewMax",
  };
}

/** One non-streaming OpenRouter attempt. Null on any failure;
 *  callers own the fallback ladder and validation. */
export async function completeOpenRouter(
  opts: OpenRouterCallOpts
): Promise<OpenRouterResult | null> {
  const env = opts.env ?? process.env;
  const pre = preflight(opts);
  if (!pre) return null;
  const spec = OPENROUTER_MODELS[opts.model];
  const startedAt = Date.now();
  const remaining = opts.deadline
    ? opts.deadline - startedAt
    : opts.timeoutMs;
  if (remaining < 1_000) return null;
  if (!(await acquireSlot(opts.deadline))) return null;
  const circuitId = `${opts.job}:${opts.model}`;
  try {
    const fetchFn = opts.fetchFn ?? fetch;
    const timeoutSignal = AbortSignal.timeout(
      Math.min(opts.timeoutMs, remaining)
    );
    const res = await fetchFn(
      "https://openrouter.ai/api/v1/chat/completions",
      {
        method: "POST",
        headers: headers(pre.key),
        signal: opts.signal
          ? AbortSignal.any([opts.signal, timeoutSignal])
          : timeoutSignal,
        body: JSON.stringify(buildOpenRouterBody(opts, false)),
      }
    );
    const latencyMs = Date.now() - startedAt;
    if (!res.ok) {
      await res.text().catch(() => "");
      guardRecord(0);
      circuitRecord(circuitId, false, Date.now());
      logAttempt({
        job: opts.job,
        model: spec.id,
        providers: pre.providers,
        zdr: requireZdr(opts.routing ?? DEFAULT_AI_ROUTING, env),
        provider: null,
        status: res.status,
        ok: false,
        latencyMs,
        promptTokens: null,
        completionTokens: null,
        estimatedCostUsd: 0,
      });
      return null;
    }
    const data = (await res.json().catch(() => null)) as {
      choices?: { message?: { content?: string } }[];
      provider?: string;
      usage?: UsageShape;
    } | null;
    const text = data?.choices?.[0]?.message?.content?.trim() ?? "";
    const cost = estimateCostUsd(opts.model, data?.usage);
    guardRecord(cost);
    circuitRecord(circuitId, text.length > 0, Date.now());
    logAttempt({
      job: opts.job,
      model: spec.id,
      providers: pre.providers,
      zdr: requireZdr(opts.routing ?? DEFAULT_AI_ROUTING, env),
      provider: data?.provider ?? null,
      status: res.status,
      ok: text.length > 0,
      latencyMs,
      promptTokens: data?.usage?.prompt_tokens ?? null,
      completionTokens: data?.usage?.completion_tokens ?? null,
      cachedTokens:
        data?.usage?.prompt_tokens_details?.cached_tokens ?? null,
      estimatedCostUsd: Math.round(cost * 1e6) / 1e6,
    });
    if (!text) return null;
    return {
      text,
      model: spec.id,
      modelChoice: opts.model,
      provider: data?.provider ?? null,
      providers: pre.providers,
      promptTokens: data?.usage?.prompt_tokens ?? null,
      completionTokens: data?.usage?.completion_tokens ?? null,
      estimatedCostUsd: cost,
      latencyMs,
    };
  } catch {
    guardRecord(0);
    circuitRecord(circuitId, false, Date.now());
    logAttempt({
      job: opts.job,
      model: spec.id,
      providers: pre.providers,
      zdr: requireZdr(opts.routing ?? DEFAULT_AI_ROUTING, env),
      provider: null,
      status: null,
      ok: false,
      latencyMs: Date.now() - startedAt,
      promptTokens: null,
      completionTokens: null,
      estimatedCostUsd: 0,
      error: "fetch_failed_or_timeout",
    });
    return null;
  } finally {
    releaseSlot();
  }
}

export interface OpenRouterLadderOpts<T>
  extends Omit<OpenRouterCallOpts, "job" | "model"> {
  job: Exclude<OpenRouterJob, "fallback">;
  /** Server validator stays authority: null rejects the attempt. */
  validate: (text: string) => T | null;
  /** One repair attempt on the primary model when validation
   *  fails and the deadline comfortably allows it. */
  repair?: boolean;
}

export interface OpenRouterLadderResult<T> {
  value: T;
  text: string;
  model: string;
  provider: string | null;
}

/**
 * Primary model, one optional repair, then Luna on the fallback
 * key. Gemini behind this is the caller's job. A validation
 * failure is a failed attempt, never shipped output.
 */
export async function completeOpenRouterLadder<T>(
  opts: OpenRouterLadderOpts<T>
): Promise<OpenRouterLadderResult<T> | null> {
  const env = opts.env ?? process.env;
  const routing = opts.routing ?? DEFAULT_AI_ROUTING;
  if (!openRouterLaneConfigured(opts.job, routing, env)) return null;
  const primary = modelChoiceForJob(opts.job, routing, env);

  const attempt = async (
    job: OpenRouterJob,
    model: OpenRouterModelChoice,
    messages: OpenRouterMessage[]
  ): Promise<OpenRouterLadderResult<T> | "invalid" | null> => {
    const res = await completeOpenRouter({ ...opts, job, model, messages });
    if (!res) return null;
    const value = opts.validate(res.text);
    if (value === null) return "invalid";
    return { value, text: res.text, model: res.model, provider: res.provider };
  };

  const first = await attempt(opts.job, primary, opts.messages);
  if (first && first !== "invalid") return first;

  if (
    first === "invalid" &&
    opts.repair !== false &&
    (!opts.deadline || opts.deadline - Date.now() > 8_000)
  ) {
    const repaired = await attempt(opts.job, primary, [
      ...opts.messages,
      {
        role: "user",
        content:
          "Your previous reply did not pass server validation. Reply again with ONLY the corrected JSON object, matching the requested shape exactly. No prose, no markdown fences.",
      },
    ]);
    if (repaired && repaired !== "invalid") return repaired;
  }

  if (routing.lunaFallback && primary !== "luna") {
    if (!opts.deadline || opts.deadline - Date.now() > 2_000) {
      const luna = await attempt("fallback", "luna", opts.messages);
      if (luna && luna !== "invalid") return luna;
    }
  }
  return null;
}

// ---------- Streaming (Coach) ----------

export interface OpenRouterStream {
  model: string;
  provider: string | null;
  firstText: string;
  nextDelta: () => Promise<string | null>;
  cancel: () => void;
}

function streamEventParts(rawEvent: string): {
  text: string;
  provider: string | null;
  usage: UsageShape | undefined;
} {
  let text = "";
  let provider: string | null = null;
  let usage: UsageShape | undefined;
  for (const line of rawEvent.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed.startsWith("data:")) continue;
    const payload = trimmed.slice(5).trim();
    if (!payload || payload === "[DONE]") continue;
    try {
      const data = JSON.parse(payload) as {
        choices?: { delta?: { content?: string } }[];
        provider?: string;
        usage?: UsageShape;
      };
      text += data.choices?.[0]?.delta?.content ?? "";
      if (data.provider) provider = data.provider;
      if (data.usage) usage = data.usage;
    } catch {
      // Partial or keep-alive frame.
    }
  }
  return { text, provider, usage };
}

async function openOneStream(
  opts: OpenRouterCallOpts & { firstTokenTimeoutMs: number }
): Promise<OpenRouterStream | null> {
  const pre = preflight(opts);
  if (!pre) return null;
  const spec = OPENROUTER_MODELS[opts.model];
  const startedAt = Date.now();
  if (!(await acquireSlot(opts.deadline))) return null;
  const controller = new AbortController();
  const queue: (string | null)[] = [];
  let waiter: ((v: string | null) => void) | null = null;
  let ended = false;
  let provider: string | null = null;
  let usage: UsageShape | undefined;
  let status: number | null = null;
  let logged = false;
  const circuitId = `${opts.job}:${opts.model}`;

  const push = (v: string | null) => {
    if (waiter) {
      const w = waiter;
      waiter = null;
      w(v);
    } else {
      queue.push(v);
    }
  };
  const finish = (ok: boolean) => {
    if (ended) return;
    ended = true;
    if (!logged) {
      logged = true;
      const cost = estimateCostUsd(opts.model, usage);
      guardRecord(cost);
      circuitRecord(circuitId, ok, Date.now());
      logAttempt({
        job: opts.job,
        model: spec.id,
        providers: pre.providers,
        zdr: requireZdr(opts.routing ?? DEFAULT_AI_ROUTING, opts.env ?? process.env),
        provider,
        status,
        ok,
        stream: true,
        latencyMs: Date.now() - startedAt,
        promptTokens: usage?.prompt_tokens ?? null,
        completionTokens: usage?.completion_tokens ?? null,
        estimatedCostUsd: Math.round(cost * 1e6) / 1e6,
      });
    }
    releaseSlot();
    push(null);
  };
  const nextDelta = (): Promise<string | null> => {
    if (queue.length > 0) return Promise.resolve(queue.shift() ?? null);
    if (ended) return Promise.resolve(null);
    return new Promise<string | null>((resolve) => {
      waiter = resolve;
    });
  };

  void (async () => {
    try {
      const fetchFn = opts.fetchFn ?? fetch;
      // timeoutMs caps the whole stream. deadline bounds only
      // starting attempts (first-token budget), never a reply
      // that is already streaming.
      const overall = AbortSignal.timeout(opts.timeoutMs);
      const res = await fetchFn(
        "https://openrouter.ai/api/v1/chat/completions",
        {
          method: "POST",
          headers: headers(pre.key),
          signal: AbortSignal.any(
            opts.signal
              ? [controller.signal, overall, opts.signal]
              : [controller.signal, overall]
          ),
          body: JSON.stringify(buildOpenRouterBody(opts, true)),
        }
      );
      status = res.status;
      if (!res.ok || !res.body) {
        await res.text().catch(() => "");
        finish(false);
        return;
      }
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let sawText = false;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        let m = buffer.match(/\r\n\r\n|\n\n|\r\r/);
        while (m && m.index !== undefined) {
          const rawEvent = buffer.slice(0, m.index);
          buffer = buffer.slice(m.index + m[0].length);
          const parts = streamEventParts(rawEvent);
          if (parts.provider) provider = parts.provider;
          if (parts.usage) usage = parts.usage;
          if (parts.text) {
            sawText = true;
            push(parts.text);
          }
          m = buffer.match(/\r\n\r\n|\n\n|\r\r/);
        }
      }
      const tail = streamEventParts(buffer);
      if (tail.provider) provider = tail.provider;
      if (tail.usage) usage = tail.usage;
      if (tail.text) {
        sawText = true;
        push(tail.text);
      }
      finish(sawText);
    } catch {
      finish(false);
    }
  })();

  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), opts.firstTokenTimeoutMs);
  });
  const first = await Promise.race([nextDelta(), timeout]);
  if (timer) clearTimeout(timer);
  if (first === null) {
    controller.abort();
    finish(false);
    return null;
  }
  return {
    model: spec.id,
    provider,
    firstText: first,
    nextDelta,
    cancel: () => {
      controller.abort();
      finish(true);
    },
  };
}

/**
 * Coach stream ladder: primary model, then Luna, each bounded by
 * firstTokenTimeoutMs. Once a token lands that attempt owns the
 * reply. Null means the caller runs its Gemini ladder.
 */
export async function openOpenRouterStream(
  opts: Omit<OpenRouterCallOpts, "job" | "model"> & {
    job: Exclude<OpenRouterJob, "fallback">;
    firstTokenTimeoutMs: number;
    /** Max fallback sets this false: Qwen3.7 only, no Luna. */
    allowLunaFallback?: boolean;
  }
): Promise<OpenRouterStream | null> {
  const env = opts.env ?? process.env;
  const routing = opts.routing ?? DEFAULT_AI_ROUTING;
  if (!openRouterLaneConfigured(opts.job, routing, env)) return null;
  const primary = modelChoiceForJob(opts.job, routing, env);
  const first = await openOneStream({ ...opts, job: opts.job, model: primary });
  if (first) return first;
  if (
    routing.lunaFallback &&
    opts.allowLunaFallback !== false &&
    primary !== "luna"
  ) {
    if (!opts.deadline || opts.deadline - Date.now() > 2_000) {
      return openOneStream({ ...opts, job: "fallback", model: "luna" });
    }
  }
  return null;
}
