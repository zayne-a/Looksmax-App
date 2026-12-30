// AI-designed daily tasks — slice 3 of the PSL blend (2026-11-15).
//
// After the results, ALL daily tasks are designed by the AI from the
// blend results (Zayne 2026-11-14 22:44 IST): the per-region blend
// scores drive them, WEAKEST FIXABLE REGION FIRST. This route takes
// the already-scored blend (region scores + soft criteria + geometry
// measurements + Potential + quiz answers) and returns structured
// daily tasks mapped to the 5 plan sections (skin, diet, exercise,
// style, sleep) — each task with a title, detail, frequency, and a
// why tied to the specific score/reason it addresses. Sleep joined
// the section set 2026-11-15 (Zayne: sleep is a full aspect of
// the personalised plan, not one task buried in Exercise).
//
// AI SUGGESTIONS ARE FREE (Zayne 2026-11-14 22:46 IST, explicit
// override): the AI's looksmaxxing suggestions are NOT constrained
// to the verified method library and are NOT vetted against it — the
// whole point is the app does not need to hand-pick and add
// everything to the library first. Do NOT add a library guardrail.
// The only bound is safety: no drugs, steroids, surgery, or medical
// procedures — daily habits only. That is a safety floor, not a
// library constraint, and it does not limit WHICH methods the AI
// may suggest.
//
// WEAKEST FIXABLE FIRST: the model ranks the scored signals by
// weakness × fixability. Skin, eye area, hair/framing, and the
// lower third (via body fat) are fixable by daily tasks; midface
// length and upper-third proportions are bone — no task moves them,
// so they rank last for task design (they may still inform style /
// hair-framing tasks). The route validates the trace server-side:
// at least one task must address the weakest fixable signal, or the
// attempt fails and the ladder retries.
//
// NO PHOTO: this route never sees the face — the blend results ARE
// the analysis of the picture. The caller sends them; the model
// designs from the scores, and must cite only the scores it was
// given (never invented scores, never promised outcomes).
//
// TIER: Pro-only (server-side, like /api/weekly-plan). Free users
// never get AI-designed tasks — they keep the instant KB plan
// exactly as today. No token → 401; valid token but not premium /
// admin → 403. The native client gates on isPremium too, but the
// server is the authority.
//
// LANGUAGE (Zayne, 2026-11-15): the caller sends `language` (the
// English language name, same as /api/support) and the tasks are
// designed IN that language — titles, details, frequencies,
// whyYou, summaries. JSON keys, section ids and `addresses`
// values stay English (they are programmatic). Absent or
// unrecognised → English, exactly as before.
//
// DAILY MODE (Zayne, 2026-11-15 — the nightly build): `mode:
// "daily"` designs TOMORROW in full detail from the persona — the
// night audit (done/missed, weakest section), the scan, the
// check-ins, adherence, and the protocol pool (the user's own
// protocol tasks, sent by the client). The AI checks the RESOURCES
// against the PERSONA: protocols first (select/adapt/extend), the
// KB excerpts + scraped method library as grounding, and beyond
// the protocols where it helps — with a named source per
// beyond-protocol task. Web sourcing is the model's knowledge of
// real published methods, named per task — there is NO live web
// search wired (Gemini search grounding is paid; the no-paid-APIs
// rule forbids it). The day is GUIDED: ordered, timed, exact —
// not a suggestion list. Every task carries a payoff line (what
// you get if you keep it up) and the hard exclusions from the
// persona's attributes (bald/shaved → no hair tasks; no beard →
// no beard tasks; no glasses → no frames task). Daily mode leads
// with Flash-Lite (500 RPD — the daily workhorse) and falls back
// to Flash; weekly mode is unchanged (Flash leads, Lite falls
// back). One call per user per night, cached per day client-side.
//
// Failure is explicit and fast: a 25s hard timeout per Gemini
// attempt, a 55s overall deadline, and a 503 { ok: false, error:
// "ai_unavailable" } when every attempt fails — the caller keeps the
// instant KB plan. The route never blocks a routine on AI.

import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";

import {
  coachMethodsPromptBlock,
  retrieveCoachMethods,
} from "@/lib/coach-methods";
import { getRelevantKbExcerpts } from "@/lib/kb";
import {
  formatMealSummary,
  parseMealSummary,
  type MealDaySummary,
} from "@/lib/meal-foods";
import type { QuizAnswers } from "@/lib/types";
import { aiRoutingForLane } from "@/lib/ai-routing";
import {
  completeOpenRouterLadder,
  openRouterJobKey,
  openRouterKillSwitch,
} from "@/lib/openrouter";

export const maxDuration = 60;

// Scoring ladder: 3.6 LEADS, Lite is the fallback. 3.8 is NOT in
// this route's ladder — it has hung past 30s on EVERY probe in
// this project (slice 1, and again 2026-11-15), so including it
// only burns the 55s deadline on hangs. Lite is the proven
// fallback here: it answered the full plan prompt in ~5s with a
// complete 4-section plan while 3.6 503'd on it. The response
// names the model actually used, so a Lite plan is visible,
// never silent.
const FLASH_LEAD = "gemini-3.6-flash";
const LITE_MODEL = "gemini-3.5-flash-lite";

// Hard timeout per Gemini attempt; overall deadline for the route.
// Same numbers as /api/score-ai: text calls through this egress
// path run ~15s, so 25s hard-caps any single call while letting
// real attempts land. Deadline is 55s (maxDuration 60).
const ATTEMPT_TIMEOUT_MS = 25_000;
const OVERALL_DEADLINE_MS = 55_000;
const MAX_FLASH_KEYS = 5;
const KEY_COOLDOWN_MS = 60_000;

// Task-count bounds: the prompt asks 3–4 tasks per section (12–16
// total). Fewer than 8 total tasks is not a plan — the attempt
// fails and the ladder retries.
const MIN_TASKS_PER_SECTION = 1;
const MIN_TASKS_TOTAL = 10;
// Intake today is deliberately slim: exactly two tasks in each
// section, capped context, short output. Weekly anchors refine
// later in the background, so first plan reliability wins here.
export const INTAKE_TODAY_TASKS_PER_SECTION = 2;
export const INTAKE_TODAY_MAX_TOKENS = 1600;
export const INTAKE_TODAY_PROTOCOL_CAP = 15;
export const INTAKE_TODAY_PROFILE_CAP = 2500;
export const INTAKE_TODAY_LEAD_ATTEMPT_MS = 12_000;
export const INTAKE_TODAY_FALLBACK_RESERVE_MS = 18_000;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** keyIndex → cooldown-until (epoch ms). Module-level: persists across
 *  requests in a warm serverless instance. */
const keyCooldowns = new Map<number, number>();

/** Round-robin cursor: consecutive requests start from different keys. */
let keyCursor = 0;

function getApiKeys(): string[] {
  const pool = (process.env.GEMINI_API_KEYS ?? "")
    .split(",")
    .map((k) => k.trim())
    .filter((k) => k.length > 0);
  if (pool.length > 0) return pool;
  const single = process.env.GEMINI_API_KEY?.trim();
  return single ? [single] : [];
}

function isKeyCoolingDown(index: number, now: number): boolean {
  const until = keyCooldowns.get(index);
  return until !== undefined && until > now;
}

/**
 * Key indexes in the order this request should try them: round-robin
 * from the cursor, skipping keys in cooldown — unless EVERY key is
 * cooling down, in which case all keys are returned in rotation order.
 */
function orderedKeyIndexes(count: number, now: number): number[] {
  const start = keyCursor % count;
  keyCursor += 1;
  const rotated = Array.from({ length: count }, (_, i) => (start + i) % count);
  const available = rotated.filter((i) => !isKeyCoolingDown(i, now));
  return available.length > 0 ? available : rotated;
}

/**
 * Quota / rate-limit signals: HTTP 429, or a RESOURCE_EXHAUSTED body.
 * HTTP 503 is deliberately NOT a quota signal: Google returns 503
 * UNAVAILABLE for per-MODEL high demand, which says nothing about the
 * key's quota — another model on the same key is usually healthy.
 */
function isQuotaError(status: number, body: string): boolean {
  if (status === 429) return true;
  return body.includes("RESOURCE_EXHAUSTED");
}

/**
 * Permission signals: HTTP 403. This is KEY-level (invalid/revoked
 * key, API not enabled, key restrictions) — trying another model on
 * the same key is futile, so a 403 abandons the key like a quota
 * error does. (Proven in the harness: several pool keys 403 while
 * others answer fine — the pool has dead keys in it.)
 */
function isPermissionError(status: number): boolean {
  return status === 403;
}

function isTimeoutError(err: unknown): boolean {
  if (typeof err !== "object" || err === null) return false;
  const name = (err as { name?: unknown }).name;
  return name === "TimeoutError" || name === "AbortError";
}

/**
 * Model-unavailable signals: HTTP 503. Google returns 503
 * UNAVAILABLE for per-MODEL high demand — capacity is per-model,
 * not per-key, so retrying the SAME model on another key is futile.
 * A 503 skips the model for the rest of the request (the ladder
 * moves to the next model instead of burning the deadline on the
 * same overloaded one). Proven 2026-11-15: 3.6-flash 503'd the
 * full plan prompt on consecutive attempts while answering a short
 * probe fine — and Lite answered the same prompt in ~5s.
 */
function isUnavailableError(status: number): boolean {
  return status === 503;
}

// ---------- Signals ----------

type SectionId = "skin" | "diet" | "exercise" | "style" | "sleep";

const SECTION_IDS: SectionId[] = ["skin", "diet", "exercise", "style", "sleep"];

const SECTION_TITLES: Record<SectionId, string> = {
  skin: "Skin",
  diet: "Diet",
  exercise: "Exercise",
  style: "Style",
  sleep: "Sleep",
};

/** The 8 scored signals the tasks can address (4 AI region scores +
 *  4 face criteria — the same signals /api/score-ai returns).
 *  photoQuality is a confidence signal, never a task target. */
type SignalKey =
  | "eyes"
  | "midface"
  | "lowerThird"
  | "upperThird"
  | "skinQuality"
  | "eyeArea"
  | "hairFraming"
  | "overallImpression";

const SIGNAL_KEYS: SignalKey[] = [
  "eyes",
  "midface",
  "lowerThird",
  "upperThird",
  "skinQuality",
  "eyeArea",
  "hairFraming",
  "overallImpression",
];

/**
 * Fixability: which signals daily tasks can actually move.
 * - fixable: skin, eye area (sleep / under-eye care), hair/framing,
 *   lower third (body fat via diet + exercise, jaw work), overall
 *   impression (grooming / style), eyes (brows, sleep).
 * - bone: midface length and upper-third proportions are structure
 *   — no daily task moves them. They rank last for task design, and
 *   may only inform style / hair-framing tasks.
 */
const FIXABLE: Record<SignalKey, boolean> = {
  eyes: true,
  midface: false,
  lowerThird: true,
  upperThird: false,
  skinQuality: true,
  eyeArea: true,
  hairFraming: true,
  overallImpression: true,
};

type ScoredSignal = { score: number | null; reason: string };

type BlendInput = {
  criteria: Partial<Record<SignalKey, ScoredSignal>> & {
    photoQuality?: ScoredSignal;
  };
  regions: Partial<Record<SignalKey, ScoredSignal>> | null;
  potential: {
    value: number | null;
    reason: string;
    headroom: number | null;
  } | null;
  blendedPsl: number | null;
  gPart: number | null;
  aPart: number | null;
};

/** All 8 signals with their scores, merged from criteria + regions.
 *  A signal with no score (null — the AI could not judge it) is
 *  absent from the map: no task may target an unscored signal. */
function signalScores(blend: BlendInput): Map<SignalKey, ScoredSignal> {
  const out = new Map<SignalKey, ScoredSignal>();
  const take = (key: SignalKey, entry: ScoredSignal | undefined) => {
    if (!entry) return;
    if (typeof entry.score === "number" && Number.isFinite(entry.score)) {
      out.set(key, {
        score: clamp(entry.score, 0, 100),
        reason: typeof entry.reason === "string" ? entry.reason : "",
      });
    }
  };
  take("skinQuality", blend.criteria.skinQuality);
  take("eyeArea", blend.criteria.eyeArea);
  take("hairFraming", blend.criteria.hairFraming);
  take("overallImpression", blend.criteria.overallImpression);
  if (blend.regions) {
    take("eyes", blend.regions.eyes);
    take("midface", blend.regions.midface);
    take("lowerThird", blend.regions.lowerThird);
    take("upperThird", blend.regions.upperThird);
  }
  return out;
}

/** The weakest FIXABLE signal — the one the tasks must lead with.
 *  Null when no fixable signal was scored (a degenerate blend). */
function weakestFixable(scores: Map<SignalKey, ScoredSignal>): SignalKey | null {
  let weakest: SignalKey | null = null;
  let lowest = Infinity;
  for (const [key, entry] of scores) {
    if (!FIXABLE[key]) continue;
    const s = entry.score;
    if (s !== null && s < lowest) {
      lowest = s;
      weakest = key;
    }
  }
  return weakest;
}

// ---------- Response shape ----------

interface AiTask {
  title: string;
  detail: string;
  frequency: string;
  whyYou: string;
  /** The signal this task addresses — one of the 8 keys, or
   *  "general" for a task that serves the whole face (e.g. sleep). */
  addresses: SignalKey | "general";
  /** Daily mode only: the consistency payoff — what the user gets
   *  if they keep this task up for 2–4 weeks. Absent on weekly
   *  plans (the client fills those from its payoff map). */
  payoff?: string;
  /** Daily mode only: the named source for a task that came from
   *  beyond the protocols (a method name / guide). Protocol tasks
   *  carry no source. */
  source?: string;
}

/** The nightly build's persona context (mode "daily" only) — the
 *  client sends this as `day`. Every field is optional at parse
 *  time: a partial context degrades the prompt, never 400s. */
interface DayContextInput {
  journeyDay: number | null;
  journeyWeek: number | null;
  phase: string | null;
  adherenceOverall: number | null;
  adherencePerSection: Partial<Record<SectionId, number>>;
  yesterdayMissed: { sectionId: string; title: string }[];
  yesterdayTasks: string[];
  weakestSection: SectionId | null;
  checkin: {
    adherence: string | null;
    skinReaction: string | null;
    sleepQuality: string | null;
    weightTrend: string | null;
    createdAt: string | null;
  } | null;
  daysSinceScan: number | null;
  auditDone: number | null;
  auditTotal: number | null;
  auditMissedBySection: Partial<Record<SectionId, number>>;
  /** Recent REAL logged-meal days (meal tracker), newest first.
   *  Empty when the user logged nothing — diet tasks then design
   *  from targets/protocols only, never invented food. */
  meals: MealDaySummary[];
  coachSteer: string | null;
  coachProfile: string | null;
}

/** One protocol-pool entry (mode "daily" only) — the client's
 *  flattened effective-plan tasks, the grounded base the AI draws
 *  from first. */
interface ProtocolPoolEntryInput {
  sectionId: SectionId;
  title: string;
  detail: string;
  frequency: string;
  requiresHair: boolean;
  requiresBeard: boolean;
  requiresGlasses: boolean;
}

interface AiSection {
  id: SectionId;
  title: string;
  summary: string;
  whyForYou: string;
  tasks: AiTask[];
}

// ---------- Hard personalization gates ----------
//
// The Coach plan builder must never fall back to generic fixed
// tasks (a haircut for a bald user, 10,000 steps for someone who
// ruled step targets out, a serum for someone who owns none).
// Gates are derived server-side from the quiz fields AND the
// coachProfile summary text (native sends it in day.coachProfile
// and top-level; POST merges both before building). The same
// gates are (a) printed as a HARD EXCLUSIONS block in the daily
// and intake-today prompts and (b) enforced in parsePlan, so a
// violating plan returns null and the ladder retries instead of
// shipping a generic task. Unknown means omit: unknown hair
// status omits haircut/styling, unknown movement acceptance
// omits step-count targets, and a named product type the profile
// does not list as owned/keep is omitted.

export interface PlanGate {
  id: string;
  instruction: string;
  titlePattern: RegExp;
  detailPattern: RegExp;
}

export interface PlanMetrics {
  heightCm: number | null;
  heightLabel: string | null;
  weightKg: number | null;
  goalWeightKg: number | null;
  bodyFatPct: number | null;
  waistCm: number | null;
  bmi: number | null;
  activityLevel: string | null;
  trainingExperience: string | null;
  waterLabel: string | null;
  labels: string[];
}

export interface PlanGates {
  gates: PlanGate[];
  exclusions: string[];
  ruledOut: string[];
  ownedProducts: string[];
  timeCapMinutes: number | null;
  /** False only for non-English plans, where the English
   *  citation keywords cannot judge a whyYou. */
  requireWhyCitation: boolean;
  metrics: PlanMetrics;
  allowedMetricNumbers: {
    heightCm: number[];
    weightKg: number[];
    bodyFatPct: number[];
    waistCm: number[];
    bmi: number[];
  };
}

/** Remove negated / free-from mentions so "no haircut today",
 *  "avoid fragrance, use the kept cleanser" and "fragrance-free"
 *  do not trip a ban, while the positive task next to them does. */
function stripNegatedMentions(text: string): string {
  return text
    .replace(
      /\b(?:dairy|egg|meat|fragrance|serum|sugar|caffeine|gluten)-free\s+(?:yogurt|yoghurt|milk|cheese|burger|mayo|products?|routine|option)?/gi,
      " "
    )
    .replace(/\b[a-z]+-free\b/gi, " ")
    .replace(/\b(?:oat|almond|soy|soya|coconut|rice|cashew)\s+(?:milk|cream|yogurt|yoghurt)\b/gi, " plant drink ")
    .replace(/\b(?:peanut|almond|cashew|hazelnut)\s+butter\b/gi, " nut spread ")
    .replace(/\bjump-?start\w*/gi, " begin ")
    .replace(
      /\b(?:no|not|never|avoid|without|skip|don'?t|do not|instead of|rather than|free of|leave out|omit)\b[^.;,:]*/gi,
      " "
    );
}

function taskViolatesGate(
  task: { title: string; detail: string },
  gate: PlanGate
): boolean {
  const title = stripNegatedMentions(task.title);
  const detail = stripNegatedMentions(task.detail);
  return gate.titlePattern.test(title) || gate.detailPattern.test(detail);
}

function metricNumbersIn(
  text: string,
  patterns: RegExp[]
): number[] {
  const out: number[] = [];
  for (const pattern of patterns) {
    const re = new RegExp(pattern.source, "gi");
    let m: RegExpExecArray | null;
    while ((m = re.exec(text)) !== null) {
      const n = Number(m[1]);
      if (Number.isFinite(n)) out.push(n);
    }
  }
  return out;
}

function metricNumberAllowed(n: number, allowed: number[]): boolean {
  return allowed.some((v) => Math.abs(v - n) < 0.6);
}

/**
 * Server-side gate validation for a parsed plan. Returns true
 * only when no task violates a derived gate, no task states a
 * BMI / weight / height / body-fat / waist number that is not
 * present in the profile or quiz, and no single task (or the
 * exercise section together) exceeds a stated time cap.
 */
function citesSpecificFact(whyYou: string): boolean {
  if (/\d/.test(whyYou)) return true;
  if (
    /\b(?:skinQuality|eyeArea|hairFraming|overallImpression|lowerThird|upperThird|midface|weakest (?:fixable )?signal|scan score|audit|check-in|coach profile|quiz answer)\b/i.test(
      whyYou
    )
  ) {
    return true;
  }
  return /\byou(?:'re| are| have| wear| use| keep| own| said| reported| stated| missed| logged| ruled| asked| want| need)\b[^.]{0,70}\b(?:vegetarian|vegan|bald|shaved|fragrance|allerg\w*|injur\w*|glasses|beard|hair|skin|sleep|goal|budget|schedule|minutes|products?|cleanser|serum|moisturi[sz]er|sunscreen|diet|training|equipment|gym|steps?|protein|meals?|yesterday|weakest|score)\b/i.test(
    whyYou
  ) || /\byour\b[^.]{0,50}\b(?:scan|score|weakest|audit|missed|check-in|profile|quiz|goal|allerg\w*|injur\w*|budget|schedule|stated|reported|logged|kept|owned)\b/i.test(whyYou);
}

export function validatePlanGates(
  sections: {
    id?: string;
    tasks: { title: string; detail: string; whyYou?: string }[];
  }[],
  gates: PlanGates
): boolean {
  const allowed = gates.allowedMetricNumbers;
  for (const section of sections) {
    let exerciseMinutes = 0;
    for (const task of section.tasks) {
      if (
        gates.requireWhyCitation &&
        task.whyYou !== undefined &&
        !citesSpecificFact(task.whyYou)
      ) {
        return false;
      }
      for (const gate of gates.gates) {
        if (taskViolatesGate(task, gate)) return false;
      }
      const text = `${task.title}. ${task.detail}`;
      const checks: [number[], number[]][] = [
        [
          metricNumbersIn(text, [/\bbmi\b[^0-9]{0,12}(\d+(?:\.\d+)?)/]),
          allowed.bmi,
        ],
        [
          metricNumbersIn(text, [
            /body fat[^0-9]{0,12}(\d+(?:\.\d+)?)\s*%/,
            /(\d+(?:\.\d+)?)\s*%\s*body fat/,
          ]),
          allowed.bodyFatPct,
        ],
        [
          metricNumbersIn(text, [
            /waist[^0-9]{0,12}(\d+(?:\.\d+)?)\s*cm/,
            /(\d+(?:\.\d+)?)\s*cm\s*waist/,
          ]),
          allowed.waistCm,
        ],
        [
          metricNumbersIn(text, [
            /height[^0-9]{0,12}(\d+(?:\.\d+)?)\s*cm/,
            /(\d+(?:\.\d+)?)\s*cm\s*tall/,
          ]),
          allowed.heightCm,
        ],
        [
          metricNumbersIn(text, [
            /(?:weigh|weight|bodyweight|goal|target|lose|gain|drop|shed)[^0-9]{0,20}(\d+(?:\.\d+)?)\s*kg/,
            /(\d+(?:\.\d+)?)\s*kg\s*(?:bodyweight|goal|target)/,
          ]),
          allowed.weightKg,
        ],
      ];
      for (const [found, ok] of checks) {
        for (const n of found) {
          if (!metricNumberAllowed(n, ok)) return false;
        }
      }
      if (gates.timeCapMinutes !== null && section.id !== "sleep") {
        const durationText = text
          .replace(/\b(?:wait|waiting)\s+\d+(?:\.\d+)?\s*(?:minutes?|mins?)\b/gi, " ")
          .replace(/\b\d+(?:\.\d+)?\s*(?:minutes?|mins?)\s+(?:before|after)\b[^.;]*/gi, " ");
        const durations = metricNumbersIn(durationText, [
          /(\d+(?:\.\d+)?)\s*[- ]?(?:minutes?|mins?)\b/,
        ]);
        for (const d of durations) {
          if (d > gates.timeCapMinutes) return false;
          if (section.id === "exercise") exerciseMinutes += d;
        }
        const hours = metricNumbersIn(durationText, [
          /(?:for|lasts?)\s+(\d+(?:\.\d+)?)\s*hours?\b/,
        ]);
        for (const h of hours) {
          if (h * 60 > gates.timeCapMinutes) return false;
        }
      }
    }
    if (
      gates.timeCapMinutes !== null &&
      section.id === "exercise" &&
      exerciseMinutes > gates.timeCapMinutes
    ) {
      return false;
    }
  }
  return true;
}

/** The HARD EXCLUSIONS prompt block shared by the daily and
 *  intake-today builders. Always present: the basis rule and the
 *  metrics-precision rule apply even when no gate fired. */
export function planGatesPromptBlock(gates: PlanGates): string[] {
  const lines: string[] = [
    "",
    "HARD EXCLUSIONS (absolute, override protocols, KB, methods and steer):",
  ];
  for (const exclusion of gates.exclusions) lines.push(`- ${exclusion}`);
  if (gates.ruledOut.length > 0) {
    lines.push(
      `- RULED OUT by the user, never assign these in any form: ${gates.ruledOut.join("; ")}.`
    );
  }
  if (gates.ownedProducts.length > 0) {
    lines.push(
      `- Owned/kept product types only: ${gates.ownedProducts.join(", ")}. Any other named product type is omitted.`
    );
  }
  if (gates.timeCapMinutes !== null) {
    lines.push(
      `- TIME CAP: about ${gates.timeCapMinutes} minutes a day total. State timed tasks in minutes, sum at or under the cap.`
    );
  }
  lines.push(
    "- REASONING ORDER: 1) weakest scan signal first, 2) audit metrics, goals, constraints, exclusions, 3) owned products, 4) time/budget. Every whyYou cites a specific scan/audit/quiz/profile fact; unknown basis means omit. No fixed template tasks (protein-anchored meals, cut liquid calories, walk 10000 steps, book the haircut) or default numbers unless the audit explicitly supports that exact task."
  );
  lines.push(
    gates.metrics.labels.length > 0
      ? `- METRICS PRECISION: exact metrics: ${gates.metrics.labels.join(", ")}. Use exact values for protein/calorie/movement sizing. BMI is an estimate only. Never invent a missing metric or state a height/weight/BMI/body-fat/waist number not listed.`
      : "- METRICS PRECISION: no exact metrics supplied. Never invent height/weight/BMI/body-fat/waist/protein/calorie/water numbers."
  );
  lines.push(
    "- No weight-loss/gain target without a stated goal weight or cut/build goal."
  );
  return lines;
}

const PRODUCT_TYPES: {
  id: string;
  label: string;
  mention: RegExp;
  ban: RegExp;
}[] = [
  {
    id: "cleanser",
    label: "cleanser",
    mention: /\b(?:cleanser|face wash|facial wash)\b/,
    ban: /\b(?:cleanser|face wash|facial wash)\b/,
  },
  { id: "serum", label: "serum", mention: /\bserum\b/, ban: /\bserum\b/ },
  {
    id: "moisturizer",
    label: "moisturizer",
    mention: /\b(?:moisturi[sz]er|moisturi[sz]ing cream|face cream)\b/,
    ban: /\b(?:moisturi[sz]er|moisturi[sz]ing cream|face cream)\b/,
  },
  {
    id: "sunscreen",
    label: "sunscreen",
    mention: /\b(?:sunscreen|sun cream|spf)\b/,
    ban: /\b(?:sunscreen|sun cream|spf\s*\d*)\b/,
  },
];

function quizString(
  quiz: Record<string, unknown> | null,
  key: string
): string | null {
  const v = quiz?.[key];
  return typeof v === "string" && v.trim().length > 0
    ? v.trim().toLowerCase()
    : null;
}

function quizNumber(
  quiz: Record<string, unknown> | null,
  key: string
): number | null {
  const v = quiz?.[key];
  return typeof v === "number" && Number.isFinite(v) ? v : null;
}

function firstNumber(text: string, pattern: RegExp): number | null {
  const m = text.match(pattern);
  if (!m) return null;
  const n = Number(m[1]);
  return Number.isFinite(n) ? n : null;
}

/** Exact body metrics from quiz numbers and coachProfile text.
 *  Only values actually stated are returned; nothing is derived
 *  except unit conversion of a stated value. */
function parsePlanMetrics(
  quiz: Record<string, unknown> | null,
  text: string
): PlanMetrics {
  const labels: string[] = [];
  let heightCm = quizNumber(quiz, "heightCm");
  let heightLabel: string | null =
    heightCm !== null ? `height ${heightCm} cm` : null;
  if (heightCm === null) {
    heightCm =
      firstNumber(text, /height[:\s]*(\d{2,3}(?:\.\d+)?)\s*cm/) ??
      firstNumber(text, /(\d{2,3}(?:\.\d+)?)\s*cm\s*tall/);
    if (heightCm !== null) heightLabel = `height ${heightCm} cm`;
  }
  if (heightCm === null) {
    const feet = text.match(
      /height[:\s]*(\d)\s*(?:ft|feet|')\s*(\d{1,2})?\s*(?:in|inches|")?/
    );
    if (feet) {
      const inches = feet[2] ? Number(feet[2]) : 0;
      heightCm = Math.round((Number(feet[1]) * 12 + inches) * 2.54);
      heightLabel = `height ${feet[1]} ft${inches ? ` ${inches} in` : ""}`;
    }
  }
  if (heightLabel) labels.push(heightLabel);

  const goalWeightKg =
    firstNumber(text, /(?:goal|target)\s*weight[:\s]*(\d{2,3}(?:\.\d+)?)\s*kg/) ??
    firstNumber(text, /want to (?:weigh|be)\s*(\d{2,3}(?:\.\d+)?)\s*kg/);
  const withoutGoal = text.replace(
    /(?:goal|target)\s*weight[^.\n]*/g,
    " "
  );
  let weightKg =
    quizNumber(quiz, "weightKg") ??
    firstNumber(withoutGoal, /(?:body\s*)?weight[:\s]*(\d{2,3}(?:\.\d+)?)\s*kg/) ??
    firstNumber(withoutGoal, /weighs?\s*(\d{2,3}(?:\.\d+)?)\s*kg/);
  let weightLabel: string | null =
    weightKg !== null ? `weight ${weightKg} kg` : null;
  if (weightKg === null) {
    const lb = firstNumber(
      withoutGoal,
      /(?:body\s*)?weight[:\s]*(\d{2,3}(?:\.\d+)?)\s*(?:lb|lbs|pounds)/
    );
    if (lb !== null) {
      weightKg = Math.round(lb * 0.4536 * 10) / 10;
      weightLabel = `weight ${lb} lb`;
    }
  }
  if (weightLabel) labels.push(weightLabel);
  if (goalWeightKg !== null) labels.push(`goal weight ${goalWeightKg} kg`);

  const bodyFatPct =
    firstNumber(text, /body\s*fat[:\s]*(\d+(?:\.\d+)?)\s*%/) ??
    firstNumber(text, /\bbf[:\s]*(\d+(?:\.\d+)?)\s*%/);
  if (bodyFatPct !== null) labels.push(`body fat ${bodyFatPct}%`);
  const waistCm = firstNumber(text, /waist[:\s]*(\d{2,3}(?:\.\d+)?)\s*cm/);
  if (waistCm !== null) labels.push(`waist ${waistCm} cm`);
  const bmi = firstNumber(
    text,
    /bmi[:\s]*(?:estimate[:\s]*)?(\d+(?:\.\d+)?)/
  );
  if (bmi !== null) labels.push(`BMI estimate ${bmi} (estimate only)`);

  let activityLevel =
    quizString(quiz, "activityLevel") ?? quizString(quiz, "exerciseFreq");
  if (!activityLevel) {
    const m = text.match(
      /activity(?:\s*level)?[:\s]+(sedentary|light(?:ly active)?|moderate(?:ly active)?|active|very active|athlete|low|high)/
    );
    if (m) activityLevel = m[1];
  }
  if (activityLevel) labels.push(`activity level ${activityLevel}`);

  let trainingExperience: string | null = null;
  const exp = text.match(
    /training experience[:\s]+(beginner|intermediate|advanced|none|new to training)/
  );
  if (exp) trainingExperience = exp[1];
  else if (/\bbeginner\b/.test(text)) trainingExperience = "beginner";
  else if (/\bintermediate\b/.test(text)) trainingExperience = "intermediate";
  else if (/\badvanced\b/.test(text)) trainingExperience = "advanced";
  if (trainingExperience) {
    labels.push(`training experience ${trainingExperience}`);
  }

  let waterLabel: string | null = null;
  const water = text.match(
    /water(?:\s*intake)?[:\s]*(\d+(?:\.\d+)?)\s*(ml|litres?|liters?|l)\b/
  );
  const drinks = text.match(
    /drinks?\s*(\d+(?:\.\d+)?)\s*(ml|litres?|liters?|l)\b[^.\n]{0,20}water/
  );
  const waterMatch = water ?? drinks;
  if (waterMatch) waterLabel = `water ${waterMatch[1]} ${waterMatch[2]}`;
  if (waterLabel) labels.push(waterLabel);

  return {
    heightCm,
    heightLabel,
    weightKg,
    goalWeightKg,
    bodyFatPct,
    waistCm,
    bmi,
    activityLevel,
    trainingExperience,
    waterLabel,
    labels,
  };
}

/**
 * Derive hard personalization gates from quiz fields and the
 * coachProfile summary text. `extraText` carries a coach steer
 * when the builder has one, so a ruled-out item stated there is
 * gated too. Exported for tests.
 */
export function derivePlanGates(
  quiz: Record<string, unknown> | null,
  coachProfile: string | null | undefined,
  extraText?: string | null,
  opts?: { language?: string | null }
): PlanGates {
  const text = [coachProfile ?? "", extraText ?? ""]
    .join("\n")
    .toLowerCase();
  const has = (pattern: RegExp) => pattern.test(text);
  const gateMap = new Map<string, PlanGate>();
  const add = (
    id: string,
    instruction: string,
    titlePattern: RegExp,
    detailPattern?: RegExp
  ) => {
    if (!gateMap.has(id)) {
      gateMap.set(id, {
        id,
        instruction,
        titlePattern,
        detailPattern: detailPattern ?? titlePattern,
      });
    }
  };

  const gender = quizString(quiz, "gender");
  const hairStatus = quizString(quiz, "hairStatus");
  const beardStatus = quizString(quiz, "beardStatus");
  const wearsGlasses = quizString(quiz, "wearsGlasses");
  const bodyGoal = quizString(quiz, "bodyGoal");
  const budget =
    quizString(quiz, "budget") ?? quizString(quiz, "budgetTier");
  const dietQuality = quizString(quiz, "dietQuality");
  const metrics = parsePlanMetrics(quiz, text);

  // Ruled-out / does-not-use lines, parsed first because several
  // gates below read them through the shared text patterns.
  const ruledOut: string[] = [];
  for (const line of text.split("\n")) {
    const m = line.match(
      /^\s*(?:does not want|does not use|ruled out|avoid|allergies)[:\-]\s*(.+)$/
    );
    if (m) {
      for (const item of m[1].split(/[,;]/)) {
        const clean = item.trim().replace(/\.$/, "");
        if (clean.length > 1 && clean.length < 80) ruledOut.push(clean);
      }
    }
  }

  // Hair: bald/shaved, an explicit do-not-touch, or unknown
  // status all omit haircut, styling and hair-product tasks.
  const hairBannedByText = has(
    /\bbald(?:ing)?\b|\bshaved head\b|\bhead shaved\b|\bno hair\b|do not touch (?:my |the )?hair|don'?t touch (?:my |the )?hair|leave (?:my |the )?hair alone|no hair ?cut|does not want[^.\n]*(?:hair|haircut)|hair[^.\n]*(?:do not want|leave alone)/
  );
  const hairKnown =
    hairStatus === "short" ||
    hairStatus === "full" ||
    hairStatus === "long" ||
    hairStatus === "medium" ||
    has(/\bhair[:\s][^.\n]*(?:thinning|receding|dry|oily|thick|curly|straight|wavy)\b/) ||
    has(/(?:wants?|open to|happy with|add|book|get)[^.\n]{0,30}(?:hair ?cut|hairstyle|hair styling)/);
  if (hairStatus === "bald" || hairStatus === "shaved" || hairBannedByText) {
    add(
      "hair",
      "NO HAIR TASKS: bald/shaved or hair work ruled out. No haircut, barber, styling or hair-product tasks. Scalp care and hat fit are fine.",
      /\bhair\b|\bhair ?cut\b|\bbarber\b|\bhairstyl\w*\b|\bpomade\b/,
      /\bhair ?cut\b|\bbarber\b|hair styl\w*|style (?:your |the )?hair|hair (?:product|gel|wax|oil|mask|serum|cream)|pomade|mousse|blow[- ]?dry|\bshampoo\b|\bconditioner\b/
    );
  } else if (!hairKnown) {
    add(
      "hair",
      "HAIR STATUS UNKNOWN: omit haircut, barber, styling and hair-product tasks.",
      /\bhair\b|\bhair ?cut\b|\bbarber\b|\bhairstyl\w*\b|\bpomade\b/,
      /\bhair ?cut\b|\bbarber\b|hair styl\w*|style (?:your |the )?hair|hair (?:product|gel|wax|oil|mask|serum|cream)|pomade|mousse|blow[- ]?dry|\bshampoo\b|\bconditioner\b/
    );
  }

  // Beard and glasses: only assign when the attribute is known
  // to be present.
  const beardKnown =
    beardStatus === "full" ||
    beardStatus === "stubble" ||
    has(/\b(?:has|have|growing|keeps?|wears?) (?:a )?beard\b|beard (?:care|trim|shaping|oil)/);
  if (
    gender === "female" ||
    beardStatus === "none" ||
    beardStatus === "clean" ||
    has(/\bno beard\b|clean[- ]shaven|does not want[^.\n]*beard/)
  ) {
    add(
      "beard",
      "NO BEARD TASKS: no beard, so no beard shaping, trimming or beard-product tasks.",
      /\bbeard\b|\bgoatee\b|\bmoustache\b|\bmustache\b/
    );
  } else if (!beardKnown) {
    add(
      "beard",
      "BEARD STATUS UNKNOWN: omit beard shaping, trimming and beard-product tasks.",
      /\bbeard\b|\bgoatee\b|\bmoustache\b|\bmustache\b/
    );
  }
  if (wearsGlasses === "no" || has(/\bno glasses\b|does not wear glasses/)) {
    add(
      "glasses",
      "NO GLASSES TASKS: does not wear glasses, so no frames or glasses-care tasks.",
      /\bglasses\b|\bframes\b|\bspectacles\b/
    );
  } else if (wearsGlasses !== "yes" && !has(/\bwears glasses\b|glasses wearer/)) {
    add(
      "glasses",
      "GLASSES STATUS UNKNOWN: omit frames and glasses-care tasks.",
      /\bglasses\b|\bframes\b|\bspectacles\b/
    );
  }

  // Movement: numeric step targets need explicit acceptance.
  const stepBannedByText = has(
    /(?:cannot|can'?t|do not want|don'?t want|no|avoid|hates?|ruled out)[^.\n]{0,30}(?:step target|step count|steps goal|daily steps)|step targets?[^.\n]{0,20}(?:no|not|never|ruled out)|does not want[^.\n]*steps?/
  );
  const stepAccepted =
    !stepBannedByText &&
    has(
      /(?:open to|wants?|likes?|happy with|ok with|fine with|goal is|track(?:ing)?)[^.\n]{0,40}(?:step target|step count|daily steps|steps per day)|\bstep (?:target|goal) (?:is )?(?:ok|fine|wanted)\b|training[:\s][^.\n]*\bsteps\b|goals?[:\s][^.\n]*\b\d[\d,]*\s*steps\b/
    );
  const stepPattern =
    /\b\d[\d,]*\s*(?:k\s*)?steps?\b|\bstep (?:target|goal|count)\b|\bsteps per day\b|\bdaily steps\b|\bwalk[^.;]{0,30}\bsteps?\b/;
  if (stepBannedByText) {
    add(
      "steps",
      "NO STEP TARGETS: step-count targets ruled out. Movement, if any, is gentle and time or distance based.",
      stepPattern
    );
  } else if (!stepAccepted) {
    add(
      "steps",
      "NO STEP TARGETS: movement acceptance unknown, omit step-count targets. Never default to 10000 steps.",
      stepPattern
    );
  }

  // Running and high impact: ruled out, injured, or starting
  // from sedentary all omit them.
  const injuriesLine = text.match(/injuries[:\s]+([^\n]+)/);
  const hasInjury =
    (injuriesLine !== null &&
      !/^\s*(none|no|nil|n\/a|nothing)\b/.test(injuriesLine[1])) ||
    has(
      /\b(?:knee|ankle|back|shoulder|hip|wrist|foot|leg) (?:injury|pain|problem|issue)\b|\binjured\b|\brecovering from\b/
    );
  const sedentary =
    metrics.activityLevel === "sedentary" ||
    metrics.activityLevel === "low" ||
    quizString(quiz, "exerciseFreq") === "never" ||
    has(/activity(?: level)?[:\s]+(?:sedentary|low|none)/);
  const runningBannedByText = has(
    /(?:no|do not want|don'?t want|cannot|can'?t|avoid|hates?)[^.\n]{0,25}(?:running|jogging|sprinting|jumping)|does not want[^.\n]*(?:running|jogging)/
  );
  if (hasInjury || runningBannedByText || sedentary) {
    add(
      "high-impact",
      hasInjury
        ? "INJURY ON RECORD: no running, jogging, sprinting, jumping or high-impact work. Low impact only, inside stated injury limits."
        : "NO RUNNING OR HIGH IMPACT: ruled out or starting sedentary. No running, jogging, sprinting or jumping.",
      /\brunning\b|\bjogging\b|\bsprints?\b|\bjumps?\b|\bjumping\b|\bburpees?\b|\bplyometric\w*\b|high[- ]impact|box jumps?|jump rope/
    );
  }

  // Products: a named product type is assigned only when the
  // profile lists it as owned/kept (or the user explicitly wants
  // to buy that type). Fragrance allergy, no-serum, no-skincare
  // and does-not-use lines ban their types outright.
  const productsLine = text.match(/products[:\s]+([^\n]+)/)?.[1] ?? "";
  const noSkincare = has(
    /no skincare(?: products)?|does not use[^.\n]*skincare|no products yet|has no products|products[:\s]+none\b/
  );
  const ownedOnly = has(
    /owned products only|only (?:use )?products (?:i|they) own|no new products/
  );
  const ownedProducts: string[] = [];
  const bannedProducts: typeof PRODUCT_TYPES = [];
  for (const product of PRODUCT_TYPES) {
    const negative = new RegExp(
      `(?:does not use|do not use|no|avoid|stop|drop|remove|allergic to|not using)[^.;\\n]{0,25}(?:${product.mention.source})|(?:${product.mention.source})[^.;\\n]{0,25}(?:allergy|allergic|stop|drop|remove|avoid)`
    ).test(text);
    const inProductsLine =
      product.mention.test(productsLine) &&
      !new RegExp(
        `(?:${product.mention.source})[^;]{0,40}\\((?:stop|drop|remove|avoid)`,
        "i"
      ).test(productsLine);
    const ownedCue = new RegExp(
      `(?:owns?|has|have|uses?|using|keeps?|keeping|continue|already (?:has|have|uses?)|current(?:ly)? (?:uses?|routine includes))[^.;\\n]{0,40}(?:${product.mention.source})|(?:${product.mention.source})[^.;\\n]{0,30}(?:keep|owned|already have|in (?:the )?routine)`,
      "i"
    ).test(text);
    const buyIntent = new RegExp(
      `(?:wants?|willing|open) to buy[^.;\\n]{0,30}(?:${product.mention.source})`,
      "i"
    ).test(text);
    const owned = !negative && (inProductsLine || ownedCue);
    if (owned) ownedProducts.push(product.label);
    if (negative || noSkincare || (!owned && !buyIntent)) {
      bannedProducts.push(product);
    }
  }
  if (bannedProducts.length > 0) {
    add(
      "products-not-owned",
      `NO ${bannedProducts.map((x) => x.label.toUpperCase()).join("/")}: not listed owned/kept or ruled out, omit those product tasks.`,
      new RegExp(bannedProducts.map((x) => `(?:${x.ban.source})`).join("|"))
    );
  }
  if (noSkincare) {
    add(
      "skincare-products",
      "NO SKINCARE PRODUCTS: non-product habits only (hands off face, pillowcase, shade, sleep).",
      /\btoner\b|\bexfoliant\b|\bretinol\b|\bface mask\b|skincare products?\b|\bapply (?:a |the )?(?:cream|gel|oil|balm)\b/
    );
  }
  if (
    has(
      /fragrance (?:allergy|allerg\w*|free only)|allerg\w*[^.\n]{0,25}(?:fragrance|perfume|scented)|no fragrance|no perfume|fragrance-free only|does not want[^.\n]*(?:fragrance|perfume|scented)/
    )
  ) {
    add(
      "fragrance",
      "FRAGRANCE ALLERGY/RULED OUT: no fragranced products, perfume or cologne. Kept products must be fragrance-free.",
      /\bfragrance\b|\bfragranced\b|\bperfume\b|\bcologne\b|\bscented\b|\baftershave\b/
    );
  }

  // Budget: free-only or no-buy means no purchase tasks at all.
  const freeOnly =
    (budget !== null &&
      /^(free|none|zero|no budget|free only|0)$/.test(budget)) ||
    quizNumber(quiz, "budget") === 0 ||
    has(
      /budget[:\s]+(?:free|none|zero|no budget|free only)|free[- ]only|cannot buy|can'?t afford|no money for products|do not want to buy|does not want[^.\n]*(?:buy|buying|purchases?)|no buying|not buying|no purchases/
    );
  if (freeOnly || ownedOnly) {
    add(
      "buy",
      "FREE ONLY/OWNED ONLY/NO BUYING: no buy, purchase or order tasks. Use what they have or what costs nothing.",
      /^(?:buy|purchase|order|shop for)\b|\b(?:buy|purchase|order|shop for)\b[^.;]{0,40}\b(?:products?|serum|cleanser|moisturi[sz]er|sunscreen|spf|cream|supplements?|protein|equipment|dumbbells?|clothes|shirt|shoes|groceries|food)\b/,
      /\b(?:buy|purchase|order|shop for)\b[^.;]{0,40}\b(?:products?|serum|cleanser|moisturi[sz]er|sunscreen|spf|cream|supplements?|protein|equipment|dumbbells?|clothes|shirt|shoes|groceries|food)\b/
    );
  }

  // Diet gates.
  const meatPattern =
    /\bchicken\b|\bbeef\b|\bpork\b|\bmeat\b|\bbacon\b|\bham\b|\bturkey\b|\blamb\b|\bsausages?\b/;
  const fishPattern =
    /\bfish\b|\bseafood\b|\btuna\b|\bsalmon\b|\bshrimp\b|\bprawns?\b/;
  const dairyPattern =
    /\bdairy\b|\bmilk\b|\bcheese\b|\byogurt\b|\byoghurt\b|\bbutter\b|\bwhey\b|\bpaneer\b|\bcurd\b/;
  const eggPattern = /\beggs?\b|\bomelette\b|\bomelet\b/;
  const isVegan = has(/\bvegan\b/);
  const isVegetarian = isVegan || has(/\bvegetarian\b|\bveg diet\b/);
  const isPescatarian = has(/\bpescatarian\b/);
  if (isVegetarian || isPescatarian || has(/\bno meat\b|does not eat meat/)) {
    add(
      "meat",
      "NO MEAT: diet tasks use only foods inside the stated diet.",
      meatPattern
    );
  }
  if ((isVegetarian && !isPescatarian) || has(/\bno fish\b|no seafood/)) {
    add("fish", "NO FISH OR SEAFOOD for this user.", fishPattern);
  }
  if (isVegan || has(/\bno dairy\b|dairy-free|lactose intolerant|milk allergy|does not (?:eat|use) dairy/)) {
    add(
      "dairy",
      "NO DAIRY: no milk, cheese, yogurt, butter or whey tasks.",
      dairyPattern
    );
  }
  if (isVegan || has(/\bno eggs?\b|egg allergy|does not eat eggs?/)) {
    add("egg", "NO EGGS for this user.", eggPattern);
  }
  if (has(/\bhalal\b|\bkosher\b/)) {
    add(
      "pork",
      "HALAL/KOSHER on record: never assign pork, bacon or ham.",
      /\bpork\b|\bbacon\b|\bham\b/
    );
  }
  if (
    has(
      /no protein (?:tracking|target|counting)|does not want[^.\n]*(?:protein tracking|protein target|macro tracking)|no macro tracking|stop tracking protein/
    )
  ) {
    add(
      "protein-tracking",
      "NO PROTEIN TRACKING: no protein target or tracking task. Meal structure and quality only.",
      /protein (?:target|goal|tracking)|track[^.;]{0,25}protein|\b\d+\s*g(?:rams?)?\s+(?:of\s+)?protein\b/
    );
  }
  if (
    has(
      /no calorie (?:counting|tracking|target)|does not want[^.\n]*calorie (?:counting|tracking)|no counting calories/
    )
  ) {
    add(
      "calorie-counting",
      "NO CALORIE COUNTING: no calorie target or tracking task.",
      /calorie (?:target|counting|tracking|deficit)|\b\d{3,4}\s*(?:kcal|calories)\b/
    );
  }
  if (
    has(
      /no strict diet|does not want[^.\n]*(?:strict diet|diet plan|dieting)|no dieting|flexible eating only/
    )
  ) {
    add(
      "strict-diet",
      "NO STRICT DIET: no calorie-deficit, fasting or rigid diet-plan tasks.",
      /calorie deficit|strict diet|diet plan|intermittent fasting|\bfasting\b|cut out[^.;]{0,30}(?:food|sugar|carbs)/
    );
  }
  if (dietQuality === "poor") {
    // Not a ban: recorded so the prompt basis rule can cite it
    // through the quiz block. No gate added on purpose.
  }

  // Equipment: gym and named equipment need stated access.
  const equipmentKnown = has(
    /equipment[:\s][^.\n]*(?:dumbbell|barbell|gym|pull[- ]?up bar|resistance band|kettlebell|bench)|gym (?:access|member|membership)|goes to (?:the )?gym|has (?:dumbbells?|a gym|gym access)|training[:\s][^.\n]*\bgym\b/
  );
  const noEquipment = has(
    /equipment[:\s]+(?:none|no equipment|nothing)|no equipment|no gym|cannot go to (?:the )?gym|can'?t go to (?:the )?gym|home (?:workouts? )?only|bodyweight only|does not want[^.\n]*gym/
  );
  if (noEquipment || !equipmentKnown) {
    add(
      "equipment",
      noEquipment
        ? "NO GYM/EQUIPMENT: bodyweight and household-object movement only."
        : "EQUIPMENT UNKNOWN: omit gym, dumbbell, barbell and pull-up tasks.",
      /\bgym\b|\bdumbbells?\b|\bbarbells?\b|\bpull[- ]?ups?\b|\bkettlebells?\b|bench press|deadlifts?|cable machine|weight machine|lat pulldown/
    );
  }

  // Age: under 18 omits harsh actives, supplements and dieting
  // targets.
  const ageNumber =
    quizNumber(quiz, "age") ??
    firstNumber(text, /age[:\s]*(\d{1,2})\b/) ??
    firstNumber(text, /\b(\d{1,2}) years old\b/);
  const ageRange = quizString(quiz, "ageRange");
  const rangeUpper = ageRange
    ? firstNumber(ageRange, /-(\d{1,2})/)
    : null;
  const under18 =
    (ageNumber !== null && ageNumber < 18) ||
    (rangeUpper !== null && rangeUpper < 18) ||
    has(/\bunder 18\b|\bminor\b|\bteenager\b/);
  const noSupplements = has(
    /no supplements|does not want[^.\n]*supplements?|does not use[^.\n]*supplements?|supplements?[:\s]+none/
  );
  if (under18) {
    add(
      "harsh-actives",
      "UNDER 18: no harsh actives (retinoids, benzoyl peroxide, strong acids). Gentle habits only.",
      /\bretinol\b|\btretinoin\b|\badapalene\b|benzoyl peroxide|salicylic|glycolic|\baha\b|\bbha\b|chemical exfoliant|\baccutane\b|harsh actives?/
    );
    add(
      "supplements",
      "UNDER 18: no supplements, creatine, protein powder or pre-workout.",
      /\bsupplements?\b|\bcreatine\b|protein powder|pre[- ]workout|collagen powder|\bmultivitamin\b|fish oil/
    );
    add(
      "minor-dieting",
      "UNDER 18: no calorie-deficit, fasting or weight-loss target tasks.",
      /calorie deficit|\bfasting\b|weight[- ]loss (?:target|goal)|lose \d+(?:\.\d+)?\s*kg/
    );
  } else if (noSupplements) {
    add(
      "supplements",
      "NO SUPPLEMENTS: ruled out, food-first tasks only.",
      /\bsupplements?\b|\bcreatine\b|protein powder|pre[- ]workout|collagen powder|\bmultivitamin\b|fish oil/
    );
  }
  if (has(/no harsh actives|does not want[^.\n]*harsh actives|gentle (?:skincare|products) only/)) {
    add(
      "harsh-actives",
      "NO HARSH ACTIVES: no retinoids, benzoyl peroxide or strong acid tasks.",
      /\bretinol\b|\btretinoin\b|\badapalene\b|benzoyl peroxide|salicylic|glycolic|\baha\b|\bbha\b|chemical exfoliant|harsh actives?/
    );
  }

  // Weight direction and numeric sizing need their stated
  // basis: no loss/gain target without a goal weight or
  // cut/build goal, and no fixed protein, calorie or water
  // number invented from missing metrics. One combined gate
  // keeps the slim prompt slim.
  const directionKnown =
    metrics.goalWeightKg !== null ||
    bodyGoal === "cut" ||
    bodyGoal === "build" ||
    has(/body goal[:\s]+(?:cut|build|lose|gain)|goal[:\s][^.\n]*(?:lose weight|gain (?:weight|muscle)|build muscle)/);
  const numericBans: { label: string; pattern: RegExp }[] = [];
  if (!directionKnown || bodyGoal === "maintain") {
    numericBans.push({
      label: "weight-loss/gain target",
      pattern:
        /(?:lose|gain|drop|shed)\s+\d+(?:\.\d+)?\s*(?:kg|lb|lbs|pounds)|weight[- ](?:loss|gain) (?:target|goal)|target weight|goal weight/,
    });
  }
  if (metrics.weightKg === null && !gateMap.has("protein-tracking")) {
    numericBans.push({
      label: "numeric protein target (weight unknown)",
      pattern: /\b\d+\s*g(?:rams?)?\s+(?:of\s+)?protein\b|protein[^.;0-9]{0,15}\d+\s*g\b/,
    });
  }
  if (
    !(metrics.weightKg !== null && metrics.heightCm !== null && metrics.activityLevel) &&
    !has(/\bkcal\b/) &&
    !gateMap.has("calorie-counting")
  ) {
    numericBans.push({
      label: "numeric calorie target (metrics incomplete)",
      pattern:
        /\b\d{3,4}\s*(?:kcal|calories?)\s*(?:per day|a day|daily|target|deficit|day)\b|calorie target|(?:under|below|at most|limit(?:ed)? to|eat|consume|intake of)\s*\d{3,4}\s*(?:kcal|calories)\b/,
    });
  }
  if (metrics.waterLabel === null && metrics.weightKg === null) {
    numericBans.push({
      label: "fixed water target (baseline unknown)",
      pattern:
        /\b\d+(?:\.\d+)?\s*(?:l|litres?|liters?)\b[^.;]{0,25}water|water[^.;]{0,25}\b\d+(?:\.\d+)?\s*(?:l|litres?|liters?)\b|\b\d+\s+glasses of water\b/,
    });
  }
  if (numericBans.length > 0) {
    add(
      "invented-numbers",
      `NO INVENTED NUMBERS/TARGETS: omit ${numericBans.map((x) => x.label).join(", ")}.`,
      new RegExp(numericBans.map((x) => `(?:${x.pattern.source})`).join("|"))
    );
  }

  // Time cap from schedule / time-available / steer text.
  let timeCapMinutes: number | null = null;
  const capPatterns: [RegExp, number][] = [
    [/time available[:\s]*(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\b/, 1],
    [/time available[:\s]*(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\b/, 60],
    [/(?:only|just|max(?:imum)?|up to|have|got)\s+(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\b/, 1],
    [/(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)\s*(?:a day|daily|per day|each day)\b/, 1],
    [/(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)\s*(?:a day|daily|per day|each day)\b/, 60],
  ];
  for (const [pattern, mult] of capPatterns) {
    const n = firstNumber(text, pattern);
    if (n !== null) {
      timeCapMinutes = Math.round(n * mult);
      break;
    }
  }
  if (timeCapMinutes === null && has(/half an hour/)) timeCapMinutes = 30;
  if (timeCapMinutes !== null && (timeCapMinutes < 5 || timeCapMinutes > 600)) {
    timeCapMinutes = null;
  }

  // Generic fixed-template titles are banned unless the audit
  // text explicitly supports that exact task. A specific title
  // naming this user's action and basis always passes.
  const genericTitles: { pattern: RegExp; support: RegExp }[] = [
    { pattern: /protein[- ]anchored meals?/, support: /protein[- ]anchored meals?/ },
    { pattern: /(?:cut|reduce|drop) liquid calories|liquid calories/, support: /liquid calories|soda|soft drinks?|sugary drinks?/ },
    { pattern: /walk\s+10,?000 steps|10,?000 steps/, support: /10,?000 steps|step (?:target|goal)/ },
    { pattern: /book (?:the |a )?hair ?cut|get a hair ?cut/, support: /(?:want|book|get|need|goal)[^.\n]{0,30}hair ?cut|hair ?cut[^.\n]{0,20}(?:goal|wanted|booked)/ },
    { pattern: /^(?:drink more water|stay hydrated|hydrate daily)\b/, support: /water (?:goal|intake|target)|drink more water|dehydrat/ },
    { pattern: /^eat more protein\b|increase protein intake/, support: /eat more protein|protein (?:goal|target|intake)/ },
    { pattern: /(?:get|sleep) (?:8|eight) hours/, support: /(?:8|eight) hours? (?:of )?sleep|sleep (?:goal|target)/ },
    { pattern: /balanced diet|cut (?:out )?sugar|reduce sugar/, support: /sugar|balanced diet/ },
    { pattern: /^(?:morning|evening|night) skincare routine$/, support: /skincare routine/ },
    { pattern: /fix (?:your )?posture|stand up straight/, support: /posture/ },
    { pattern: /^(?:exercise|workout) (?:daily|regularly)\b/, support: /exercise (?:daily|regularly)|daily workout/ },
    { pattern: /^meal prep\b/, support: /meal prep/ },
  ];
  const unsupportedGeneric = genericTitles.filter(
    (g) => !g.support.test(text)
  );
  if (unsupportedGeneric.length > 0) {
    add(
      "generic-template",
      "NO GENERIC TEMPLATE TITLES: every title must name this user's specific action and basis, not a fixed template.",
      new RegExp(
        unsupportedGeneric.map((g) => `(?:${g.pattern.source})`).join("|"),
        "i"
      ),
      /(?!)/ 
    );
  }

  // Every ruled-out / does-not-use item becomes a ban, mapped to
  // a known pattern when possible, otherwise banned as its own
  // phrase so a stated dislike can never reappear as a task.
  const ruledOutMap: [RegExp, string, RegExp][] = [
    [/cold showers?/, "cold-shower", /cold showers?/],
    [/meditation|mindfulness/, "meditation", /\bmeditation\b|\bmindfulness\b/],
    [/journal/, "journaling", /\bjournal(?:ing)?\b/],
    [/fasting/, "fasting", /\bfasting\b|intermittent fasting/],
    [/weigh[- ]?ins?|the scale|weighing/, "weigh-in", /weigh[- ]?ins?|step on the scale|weigh yourself/],
    [/mirror checks?|checking (?:the )?mirror/, "mirror-check", /mirror checks?|check (?:the )?mirror/],
    [/selfies?|progress photos?/, "selfies", /\bselfies?\b|progress photos?/],
    [/early (?:mornings?|wake)/, "early-wake", /early (?:morning|wake)|wake (?:up )?at [0-5](?::\d{2})?\s*am/],
    [/caffeine|coffee/, "caffeine", /\bcaffeine\b|\bcoffee\b|energy drinks?/],
    [/social media/, "social-media", /social media/],
  ];
  for (const item of ruledOut) {
    let mapped = false;
    for (const [match, id, pattern] of ruledOutMap) {
      if (match.test(item)) {
        add(id, `RULED OUT: never assign ${item}.`, pattern);
        mapped = true;
      }
    }
    if (mapped) continue;
    const core = item
      .replace(/^(?:no|not|avoid|don'?t want|do not want|never)\s+/, "")
      .replace(/^(?:to\s+)/, "")
      .trim();
    const words = core.split(/\s+/).filter((w) => w.length > 2);
    if (words.length >= 1 && words.length <= 4 && core.length >= 3) {
      const escaped = words
        .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
        .join("\\s+");
      add(
        `ruled-out-${core.replace(/[^a-z0-9]+/g, "-")}`,
        `RULED OUT: never assign ${item}.`,
        new RegExp(`\\b${escaped}s?\\b`)
      );
    }
  }

  const gates = [...gateMap.values()];
  const weightNumbers: number[] = [];
  if (metrics.weightKg !== null) weightNumbers.push(metrics.weightKg);
  if (metrics.goalWeightKg !== null) weightNumbers.push(metrics.goalWeightKg);
  if (metrics.weightKg !== null && metrics.goalWeightKg !== null) {
    weightNumbers.push(
      Math.round(Math.abs(metrics.weightKg - metrics.goalWeightKg) * 10) / 10
    );
  }
  return {
    gates,
    exclusions: gates.map((g) => g.instruction),
    ruledOut: [...new Set(ruledOut)],
    ownedProducts,
    timeCapMinutes,
    requireWhyCitation: !opts?.language,
    metrics,
    allowedMetricNumbers: {
      heightCm: metrics.heightCm !== null ? [metrics.heightCm] : [],
      weightKg: weightNumbers,
      bodyFatPct: metrics.bodyFatPct !== null ? [metrics.bodyFatPct] : [],
      waistCm: metrics.waistCm !== null ? [metrics.waistCm] : [],
      bmi: metrics.bmi !== null ? [metrics.bmi] : [],
    },
  };
}

const SYSTEM_PROMPT = [
  "Reason in order: weakest scan signal first, then audit metrics, goals, constraints and exclusions, then owned products, then time and budget. No fixed template tasks; every whyYou cites a specific scan, audit, quiz or profile fact.",
  "You are a looksmaxxing coach designing a daily task plan from a face analysis.",
  "You design from the SCORES you are given — never invent scores, never re-judge the face, never promise outcomes.",
  "Your suggestions are FREE: recommend any looksmaxxing method that fits the scores — you are not limited to any list.",
  "Safety floor only: suggest daily habits — no drugs, steroids, surgery, or medical procedures.",
  "Every task must say WHY it exists, tied to the specific score and reason it addresses.",
  "Keep titles short (under 10 words), details concrete (what to do, how much, when), frequencies real (daily, 3x/week, weekly).",
  "LOGGED MEALS: when the persona carries meal-log days, the diet section designs from that real food — close the actual protein gap, react to the actual kcal range and sodium, and name the logged foods in the whyYou. A day with 1-2 meals tracked is a PARTIAL log, not a full day's intake: never call it under-eating. When no meal log is given, never claim the user ate anything.",
].join(" ");

// Daily mode (the nightly build): one guided day, designed by
// matching the RESOURCES (protocols, KB, method library, web
// knowledge) against the PERSONA (scan, audit, check-ins,
// adherence, goals, attributes). Protocols first, whatever helps
// wins — but every task is grounded, timed, exact, and honest
// about its source.
const DAILY_SYSTEM_PROMPT = [
  "Reason in order: weakest scan signal first, then audit metrics, goals, constraints and exclusions, then owned products, then time and budget. No fixed template tasks; every whyYou cites a specific scan, audit, quiz or profile fact.",
  "You are a looksmaxxing coach designing ONE guided day — today, fresh this morning — for a specific user.",
  "You design from the PERSONA you are given (their scan scores, last night's audit, check-ins, adherence, goals, attributes, and any real logged meals) and the RESOURCES listed (their protocols, KB excerpts, retrieved methods).",
  "Match resources against the persona: a resource that does not fit this user never makes the day. Never invent scores, never re-judge the face, never promise outcomes.",
  "Protocols first: select, adapt and extend the user's own protocol tasks before anything else. Beyond the protocols is allowed where it helps — a real method from the retrieved library or your knowledge of real published methods — and every beyond-protocol task names its source.",
  "Safety floor only: suggest daily habits — no drugs, steroids, surgery, or medical procedures, and no prescription-only recommendations.",
  "The day is GUIDED, not a suggestion list: ordered, timed, exact — what to do, when, in what order.",
  "Every task says WHY it exists (tied to a specific score, audit fact, or check-in) and what you GET if you keep it up (the payoff line).",
  "Keep titles short (under 10 words), details concrete (what to do, how much, when), frequencies real (daily, 3x/week, weekly).",
].join(" ");

const INTAKE_TODAY_SYSTEM_PROMPT = [
  "Reason in order: weakest scan signal first, then audit metrics, goals, constraints and exclusions, then owned products, then time and budget. No fixed template tasks; every whyYou cites a specific scan, audit, quiz or profile fact.",
  "You are a looksmaxxing coach designing TODAY only, the first personal plan after a confirmed Coach intake.",
  "Design exactly two tasks in each of skin, diet, exercise, style and sleep. Ten tasks total, no more.",
  "Use only the capped scan, quiz, Coach Profile, protocol and meal context supplied. Respect allergies, medications, injuries, products, budget, dislikes and schedule exactly.",
  "At least one task must address the named weakest fixable signal. Never invent scores or promise outcomes.",
  "Daily habits only. No drugs, steroids, surgery, medical procedures or prescription-only recommendations.",
  "Keep every field short and concrete: title under 8 words, detail one sentence, whyYou one sentence quoting the relevant score or intake fact.",
].join(" ");

// Daily output budget: ~15 tasks with detail + why + payoff.
// 3072 leaves headroom over the ~2200 a full daily design runs;
// the weekly 4096 stays for the weekly design.
const DAILY_MAX_TOKENS = 3072;
// The protocol pool is capped so a long plan can't bloat the
// prompt — the effective plan dedupes to ~50 entries anyway.
const MAX_PROTOCOL_ENTRIES = 80;

/**
 * Reply language (Zayne, 2026-10-24 — same whitelist as
 * /api/support): the native app sends the language the user
 * picked in its language selector, and the value is accepted
 * ONLY as an exact (case-insensitive) match against this list
 * of canonical English names; anything else is ignored and the
 * plan is designed in English. Raw user input is never
 * interpolated into a prompt: the name that reaches the prompt
 * always comes from this list.
 */
const PLAN_LANGUAGES = [
  "English",
  "Chinese",
  "Hindi",
  "Spanish",
  "French",
  "German",
  "Russian",
  "Portuguese",
  "Italian",
  "Romanian",
  "Azerbaijani",
  "Arabic",
  "Bengali",
  "Urdu",
  "Indonesian",
  "Japanese",
  "Turkish",
  "Korean",
  "Vietnamese",
  "Persian",
  "Swahili",
  "Marathi",
  "Tamil",
  "Telugu",
  "Polish",
  "Ukrainian",
  "Dutch",
  "Thai",
] as const;

/** The accepted non-English design language for this request, or
 *  null for English / anything unrecognised (English needs no
 *  directive). */
function sanitisePlanLanguage(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const wanted = raw.trim().toLowerCase();
  if (!wanted) return null;
  const match = PLAN_LANGUAGES.find((l) => l.toLowerCase() === wanted);
  return match && match !== "English" ? match : null;
}

/** Exported for tests: weekly prompt carries the same gates. */
export function buildUserText(
  blend: BlendInput,
  geometry: Record<string, unknown> | null,
  quiz: Record<string, unknown> | null,
  steer: string | null,
  planLanguage: string | null,
  context?: { meals: MealDaySummary[]; adherenceOverall: number | null } | null,
  coachProfile?: string | null
): string {
  const scores = signalScores(blend);
  const lines: string[] = [
    "Design the daily task plan for this face. The scores below are the full analysis — design ONLY from them.",
    "",
    "SCORED SIGNALS (0–100, 50 = average; lower = weaker and more urgent):",
  ];
  for (const key of SIGNAL_KEYS) {
    const entry = scores.get(key);
    if (entry) {
      lines.push(
        `- ${key}: ${entry.score}/100 — "${entry.reason}"${FIXABLE[key] ? "" : " [BONE — not fixable by tasks]"}`
      );
    } else {
      lines.push(`- ${key}: not scored — do NOT design tasks for it.`);
    }
  }
  lines.push(
    "",
    `Blended PSL: ${blend.blendedPsl ?? "unknown"}/8 (geometry half ${blend.gPart ?? "?"}, AI half ${blend.aPart ?? "?"})`,
    blend.potential
      ? `Potential: ${blend.potential.value ?? "unknown"}/8 — ${blend.potential.reason}`
      : "Potential: unknown"
  );
  if (geometry) {
    lines.push("", "GEOMETRY (already measured, do not re-score):", JSON.stringify(geometry));
  }
  if (quiz) {
    lines.push("", "USER CONTEXT (quiz answers — respect them, e.g. skin type, budget, body goal):", JSON.stringify(quiz));
  }
  if (context && context.meals.length > 0) {
    lines.push("", "LOGGED MEALS (real tracked food — diet section designs from this: protein gap, sodium/debloat for tomorrow's jaw, name the foods in whyYou):");
    for (const mealDay of context.meals) lines.push(`- ${formatMealSummary(mealDay)}`);
  }
  if (context && context.adherenceOverall !== null) {
    lines.push("", `ROUTINE ADHERENCE (last 7 days): ${Math.round(context.adherenceOverall * 100)}% of days had any task done. Low adherence means fewer, easier, shorter tasks; high adherence can carry more.`);
  }
  if (coachProfile) {
    lines.push("", "YOUR COACH PROFILE, shared and editable by the user. Respect allergies, medications, injuries, budget, dislikes, products and schedule exactly:", coachProfile);
  }
  lines.push(
    ...planGatesPromptBlock(
      derivePlanGates(quiz, coachProfile, steer, { language: planLanguage })
    )
  );
  if (steer) {
    // Slice 4 — Coach customise: the user steered this rebuild
    // ("more focus on skin", "less diet"). Honour the steer by
    // shifting task emphasis as asked. The weakest-fixable-first
    // order still stands UNLESS the user explicitly overrides the
    // priority ("make X the priority", "focus on X first") — only
    // then may the priority array lead with the steered signal.
    // Even when steered away from the weakest fixable signal, keep
    // at least one task addressing it (and say why in its whyYou):
    // the plan never drops the thing that needs the most work.
    lines.push(
      "",
      `USER STEER — the user asked for this change to the plan: "${steer}".`,
      "Honour it: shift task emphasis as asked (more/fewer tasks for the named area). Weakest-fixable-first still stands unless the user explicitly overrides the priority. Always keep at least one task addressing the weakest fixable signal, even when steered away from it."
    );
  }
  if (planLanguage) {
    // LANGUAGE (Zayne, 2026-11-15): every user-facing string in
    // the plan is written in the user's language. The JSON shape,
    // the section ids and the `addresses` values stay English —
    // they are programmatic, and the client validates them.
    lines.push(
      "",
      `LANGUAGE: Write ALL user-facing text in ${planLanguage} — section titles, summaries, whyForYou, and every task's title, detail, frequency and whyYou. Keep the JSON keys, the section ids ("skin", "diet", "exercise", "style", "sleep"), and the "addresses" values in English exactly as specified. Frequencies must be real ${planLanguage} words (the ${planLanguage} word for daily, 3x/week, weekly).`
    );
  }
  lines.push(
    "",
    "RULES:",
    "1. WEAKEST FIXABLE FIRST: rank the fixable signals by weakness, and design the plan around them — the weakest fixable signal gets the most task attention, and the first tasks in each section address it. Bone signals (midface, upperThird) rank LAST for task design — they may only inform style / hair-framing tasks, never head the plan.",
    "2. 3–4 tasks per section, 5 sections: skin, diet, exercise, style, sleep. Every section gets tasks; a section whose signals are strong still gets maintenance tasks.",
    "3. Each task: title, detail (concrete — what, how much, when), frequency (daily / 3x/week / weekly / once), whyYou (tied to the SPECIFIC score and reason it addresses — quote the score), addresses (the signal key it targets, or \"general\").",
    "4. Order the sections by the priority of the signals they address — the section tackling the weakest fixable signal leads.",
    "5. Return a \"priority\" array: the scored signals ranked weakest-fixable-first (fixable signals first by score ascending, then bone signals by score ascending).",
    "6. The sleep section designs wind-down, fixed-wake-time, and caffeine-cut-off tasks from the user's quiz.sleepHours and the eyeArea signal (under-eye darkness) — sleep is the lever that moves under-eyes, so its tasks address eyeArea or \"general\".",
    "",
    "Return exactly this shape, nothing else:",
    '{ "sections": [ { "id": "skin" | "diet" | "exercise" | "style" | "sleep", "title": "...", "summary": "...", "whyForYou": "...", "tasks": [ { "title": "...", "detail": "...", "frequency": "daily", "whyYou": "...", "addresses": "skinQuality" } ] } ], "priority": ["skinQuality", "lowerThird", ...] }'
  );
  return lines.join("\n");
}

/**
 * Daily mode (the nightly build): tomorrow's guided programme,
 * designed by matching the RESOURCES against the PERSONA. The
 * protocol pool is the grounded base (select/adapt/extend first);
 * the KB excerpts + retrieved methods ground the vocabulary; the
 * persona (audit, check-ins, adherence, attributes) filters and
 * drives the day. Exported for the harness (the route's own
 * prompt is unit-testable without a live call).
 */
export function buildDailyUserText(
  blend: BlendInput,
  geometry: Record<string, unknown> | null,
  quiz: Record<string, unknown> | null,
  day: DayContextInput | null,
  protocols: ProtocolPoolEntryInput[],
  planLanguage: string | null
): string {
  const scores = signalScores(blend);
  const dayLabel =
    day?.journeyDay !== null && day?.journeyDay !== undefined
      ? `day ${day.journeyDay} of their 90-day programme (week ${day.journeyWeek ?? "?"}, ${day.phase ?? "Foundation"} phase)`
      : "a day of their 90-day programme";
  const lines: string[] = [
    `Design TOMORROW's guided daily programme for this user — ${dayLabel}. The scores below are the full analysis — design ONLY from them.`,
    "",
    "SCORED SIGNALS (0–100, 50 = average; lower = weaker and more urgent):",
  ];
  for (const key of SIGNAL_KEYS) {
    const entry = scores.get(key);
    if (entry) {
      lines.push(
        `- ${key}: ${entry.score}/100 — "${entry.reason}"${FIXABLE[key] ? "" : " [BONE — not fixable by tasks]"}`
      );
    } else {
      lines.push(`- ${key}: not scored — do NOT design tasks for it.`);
    }
  }
  lines.push(
    "",
    `Blended PSL: ${blend.blendedPsl ?? "unknown"}/8 (geometry half ${blend.gPart ?? "?"}, AI half ${blend.aPart ?? "?"})`,
    blend.potential
      ? `Potential: ${blend.potential.value ?? "unknown"}/8 — ${blend.potential.reason}`
      : "Potential: unknown"
  );
  if (geometry) {
    lines.push("", "GEOMETRY (already measured, do not re-score):", JSON.stringify(geometry));
  }
  if (quiz) {
    lines.push("", "USER CONTEXT (quiz answers — respect them, e.g. skin type, budget, body goal):", JSON.stringify(quiz));
  }
  if (day) {
    const pct = (v: number | null) =>
      v === null ? "unknown" : `${Math.round(v * 100)}%`;
    lines.push("", "PERSONA — this user's state (the filter and the driver):");
    lines.push(
      `- Adherence (last 7 days): ${pct(day.adherenceOverall)} overall.` +
        (Object.keys(day.adherencePerSection).length > 0
          ? ` Per section: ${Object.entries(day.adherencePerSection)
              .map(([s, v]) => `${s} ${pct(v)}`)
              .join(", ")}.`
          : "")
    );
    if (day.auditDone !== null && day.auditTotal !== null) {
      lines.push(
        `- Yesterday's audit: ${day.auditDone}/${day.auditTotal} tasks done.` +
          (Object.keys(day.auditMissedBySection).length > 0
            ? ` Missed by section: ${Object.entries(day.auditMissedBySection)
                .map(([s, n]) => `${s} ${n}`)
                .join(", ")}.`
            : "")
      );
    }
    if (day.yesterdayMissed.length > 0) {
      lines.push(
        `- Yesterday's MISSED tasks (tomorrow's focus — resurface with a fresh angle, not the same words): ${day.yesterdayMissed
          .map((m) => `[${m.sectionId}] ${m.title}`)
          .join("; ")}`
      );
    }
    if (day.weakestSection) {
      lines.push(`- Weakest section (lowest adherence): ${day.weakestSection} — it leads tomorrow.`);
    }
    if (day.checkin) {
      const c = day.checkin;
      lines.push(
        `- Latest check-in${c.createdAt ? ` (${c.createdAt.slice(0, 10)})` : ""}: routine followed ${c.adherence ?? "unknown"}, skin reaction ${c.skinReaction ?? "unknown"}, sleep ${c.sleepQuality ?? "unknown"}, weight trend ${c.weightTrend ?? "unknown"}.`
      );
    }
    if (day.daysSinceScan !== null) {
      lines.push(`- Days since the latest scan: ${day.daysSinceScan}.`);
    }
    if (day.coachSteer) {
      lines.push(
        `- COACH CONVERSATION: the user told the Coach: "${day.coachSteer}". Today's routine MUST honour this constraint/preference/progress.`
      );
    }
    if (day.coachProfile) {
      lines.push("- YOUR COACH PROFILE, shared and editable by the user. Respect allergies, medications, injuries, budget, dislikes, products and schedule exactly:");
      lines.push(day.coachProfile);
    }
    if (day.meals.length > 0) {
      lines.push(
        "- Logged meals (real tracked food, newest first — design the diet section from this):"
      );
      for (const mealDay of day.meals) {
        lines.push(`  ${formatMealSummary(mealDay)}`);
      }
    }
  }
  if (day && day.yesterdayTasks.length > 0) {
    lines.push(
      "",
      `YESTERDAY'S TASKS (vary them — do not repeat yesterday verbatim; the morning anchor titles may stay, but change the detail/angle or rotate the non-anchor tasks): ${day.yesterdayTasks.join(" | ")}`
    );
  }
  if (protocols.length > 0) {
    lines.push(
      "",
      "PROTOCOLS — the user's own protocol tasks (the grounded base: SELECT, ADAPT and EXTEND from these first — do not invent from nothing while a protocol task fits):"
    );
    for (const p of protocols) {
      const reqs = [
        p.requiresHair ? "needs hair" : "",
        p.requiresBeard ? "needs beard" : "",
        p.requiresGlasses ? "needs glasses" : "",
      ]
        .filter(Boolean)
        .join(", ");
      lines.push(
        `- [${p.sectionId}] ${p.title} (${p.frequency}): ${p.detail}${reqs ? ` {${reqs}}` : ""}`
      );
    }
  }
  // KB excerpts (null measurements — the scan's scores are already
  // in the prompt above; the excerpts ground vocabulary and
  // constraints). Best-effort: an odd quiz shape skips the block
  // rather than failing the build. The excerpts are GENERAL — the
  // HARD EXCLUSIONS below override any hair/beard/glasses lines
  // in them.
  if (quiz) {
    try {
      const excerpts = getRelevantKbExcerpts(
        null,
        quiz as unknown as QuizAnswers
      );
      if (excerpts.trim().length > 0) {
        lines.push("", "KB EXCERPTS (matched protocols — vocabulary and constraints):", excerpts);
      }
    } catch {
      // Skip the block; the protocols above still ground the day.
    }
  }
  // Scraped methods, retrieved by what the persona needs most
  // (weakest signal + weakest section + missed tasks).
  const weakest = weakestFixable(scores);
  const methodQuery = [
    weakest ?? "",
    day?.weakestSection ?? "",
    ...(day?.yesterdayMissed.map((m) => m.title) ?? []),
  ]
    .filter(Boolean)
    .join(" ");
  if (methodQuery.trim().length > 0) {
    try {
      const methods = retrieveCoachMethods(methodQuery, 6);
      const block = coachMethodsPromptBlock(methods);
      if (block.trim().length > 0) {
        lines.push("", block);
      }
    } catch {
      // Skip the block; the day still builds.
    }
  }
  // HARD EXCLUSIONS: structured gates derived from the quiz and
  // the Coach Profile text. These override the protocols, the KB
  // excerpts and the methods, and parsePlan enforces the same
  // gates so a violating plan retries instead of shipping.
  const gates = derivePlanGates(quiz, day?.coachProfile, day?.coachSteer, { language: planLanguage });
  lines.push(...planGatesPromptBlock(gates));
  if (planLanguage) {
    lines.push(
      "",
      `LANGUAGE: Write ALL user-facing text in ${planLanguage} — section titles, summaries, whyForYou, and every task's title, detail, frequency, whyYou and payoff. Keep the JSON keys, the section ids ("skin", "diet", "exercise", "style", "sleep"), and the "addresses" values in English exactly as specified. Frequencies must be real ${planLanguage} words (the ${planLanguage} word for daily, 3x/week, weekly).`
    );
  }
  lines.push(
    "",
    "RULES:",
    "1. PROTOCOLS FIRST, WHATEVER HELPS: select, adapt and extend the PROTOCOLS above first — most of tomorrow comes from them. Where no protocol task fits what the persona needs, go beyond: a real method from the retrieved library or your knowledge of real published methods — never an invented method — and name its source in the task's \"source\" field.",
    "2. GUIDED, TIMED, EXACT: the day reads as a timed programme, not a suggestion list — skin 7:00, style 7:45, diet 12:30, exercise 18:00, sleep 22:00. Order the tasks within each section by when to do them, and make each task exact (what to do, how much, when).",
    "3. PERSONALISE FROM THE AUDIT: yesterday's missed tasks resurface with a fresh angle (new detail, new framing — not the same words); the weakest section leads the day; tasks the user completed progress (more load, more depth, more reps).",
    "4. PERSONALISE FROM THE CHECK-IN: skin reaction irritation/worse → gentler actives, drop the harsh step; poor sleep → the sleep section leads and wind-down gets the detail; weight trend up/down → the diet tasks re-target to the body goal.",
    "5. PERSONALISE FROM ADHERENCE: low adherence (under 70%) → fewer, easier tasks (3 per section, the essentials); high adherence (70%+) → progress (4 per section, deeper work).",
    "6. FULLY DETAILED: every task has concrete detail + a whyYou tied to a SPECIFIC score, audit fact, or check-in (quote it) + a payoff line — what the user gets if they keep this task up for 2–4 weeks, grounded in the task and their state.",
    "7. ANCHOR STABILITY: the morning anchor tasks (the AM routine) keep the SAME titles every day — vary their detail, never their titles. Non-anchor tasks rotate and vary.",
    "8. HARD EXCLUSIONS: never assign a task the exclusions above rule out — a task that cannot apply to this user must not appear, in any section.",
    "9. SAFETY FLOOR: daily habits only — no drugs, steroids, surgery, medical procedures, no prescription-only recommendations.",
    "10. WEAKEST FIXABLE FIRST: at least one task addresses the weakest fixable signal, and the section tackling it leads.",
    "11. 3–4 tasks per section, 5 sections: skin, diet, exercise, style, sleep. Every section gets tasks; a section whose signals are strong still gets maintenance tasks.",
    "",
    "Return exactly this shape, nothing else:",
    '{ "sections": [ { "id": "skin" | "diet" | "exercise" | "style" | "sleep", "title": "...", "summary": "...", "whyForYou": "...", "tasks": [ { "title": "...", "detail": "...", "frequency": "daily", "whyYou": "...", "addresses": "skinQuality", "payoff": "...", "source": "..." } ] } ], "priority": ["skinQuality", "lowerThird", ...] }',
    "The \"source\" field is for beyond-protocol tasks only — omit it (or leave it empty) for protocol tasks."
  );
  return lines.join("\n");
}


/** True slim intake today prompt. No KB excerpts, no retrieved
 * methods, no geometry dump, no yesterday list. Context is capped
 * again server-side even if an old client sends the heavy shape. */
export function buildIntakeTodayUserText(
  blend: BlendInput,
  quiz: Record<string, unknown> | null,
  day: DayContextInput | null,
  protocols: ProtocolPoolEntryInput[],
  planLanguage: string | null
): string {
  const scores = signalScores(blend);
  const weakest = weakestFixable(scores);
  const lines: string[] = [
    "Design TODAY only. Exactly 2 tasks per section, 5 sections, 10 tasks total.",
    weakest
      ? `WEAKEST FIXABLE SIGNAL: ${weakest}. At least one task must have addresses exactly "${weakest}", and its section should lead.`
      : "WEAKEST FIXABLE SIGNAL: none scored. Lead with the user's stated priority.",
    "",
    "SCORED SIGNALS (0-100, lower is weaker):",
  ];
  for (const key of SIGNAL_KEYS) {
    const entry = scores.get(key);
    if (entry) {
      lines.push(`- ${key}: ${entry.score}/100, ${entry.reason.slice(0, 120)}${FIXABLE[key] ? "" : " [bone, style only]"}`);
    }
  }
  lines.push(
    `Blended PSL: ${blend.blendedPsl ?? "unknown"}/8. Potential: ${blend.potential?.value ?? "unknown"}/8.`
  );
  if (quiz) {
    const allowed = [
      "gender", "age", "ageRange", "skinType", "hairStatus", "beardStatus",
      "wearsGlasses", "bodyGoal", "budget", "budgetTier", "sleepHours",
      "activityLevel", "exerciseFreq", "dietQuality", "heightCm", "weightKg",
      "goals", "skinConcerns",
    ];
    const cappedQuiz: Record<string, unknown> = {};
    for (const key of allowed) {
      if (quiz[key] !== undefined) cappedQuiz[key] = quiz[key];
    }
    lines.push("", "QUIZ, capped:", JSON.stringify(cappedQuiz).slice(0, 1200));
  }
  if (day?.coachProfile) {
    lines.push("", "COACH PROFILE, capped. Respect it exactly:", day.coachProfile.slice(0, INTAKE_TODAY_PROFILE_CAP));
  }
  if (day?.coachSteer) lines.push("", `COACH STEER: ${day.coachSteer.slice(0, 200)}`);
  if (day?.checkin) {
    lines.push("", `CHECK-IN: skin ${day.checkin.skinReaction ?? "unknown"}, sleep ${day.checkin.sleepQuality ?? "unknown"}, weight ${day.checkin.weightTrend ?? "unknown"}.`);
  }
  if (day?.meals.length) {
    lines.push("", "LATEST LOGGED MEAL DAY:", formatMealSummary(day.meals[0]));
  }
  const cappedProtocols = protocols.slice(0, INTAKE_TODAY_PROTOCOL_CAP);
  if (cappedProtocols.length) {
    lines.push("", "PROTOCOLS, capped. Select or adapt these first:");
    for (const protocol of cappedProtocols) {
      lines.push(`- [${protocol.sectionId}] ${protocol.title.slice(0, 90)}: ${protocol.detail.slice(0, 180)}`);
    }
  }
  const gates = derivePlanGates(quiz, day?.coachProfile, day?.coachSteer, { language: planLanguage });
  lines.push(...planGatesPromptBlock(gates));
  if (planLanguage) {
    lines.push("", `LANGUAGE: Write all user-facing text in ${planLanguage}. Keep JSON keys, section ids and addresses in English.`);
  }
  lines.push(
    "",
    "RULES:",
    "1. Exactly 2 tasks in each section: skin, diet, exercise, style, sleep.",
    "2. Timed and exact today: morning skin/style, meal-time diet, training window, night sleep.",
    "3. Each task: title, detail, frequency, whyYou, addresses. Payoff optional and short.",
    "4. No task may clash with HARD EXCLUSIONS or the Coach Profile. Every whyYou cites a specific fact; unknown basis means omit.",
    "5. Return priority weakest-fixable-first.",
    "",
    "Return exactly this shape, nothing else:",
    '{ "sections": [ { "id": "skin" | "diet" | "exercise" | "style" | "sleep", "title": "...", "summary": "...", "whyForYou": "...", "tasks": [ { "title": "...", "detail": "...", "frequency": "daily", "whyYou": "...", "addresses": "skinQuality", "payoff": "..." } ] } ], "priority": ["skinQuality"] }'
  );
  return lines.join("\n");
}

// ---------- Gemini ----------

async function callGemini(
  model: string,
  apiKey: string,
  userText: string,
  timeoutMs: number,
  opts?: { systemPrompt?: string; maxOutputTokens?: number }
): Promise<Response> {
  // Key is passed as a query param per the Gemini API contract; it is never logged.
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
  return fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal: AbortSignal.timeout(timeoutMs),
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: opts?.systemPrompt ?? SYSTEM_PROMPT }],
      },
      contents: [{ role: "user", parts: [{ text: userText }] }],
      generationConfig: {
        responseMimeType: "application/json",
        // Low temperature: task design must stay grounded in the
        // scores, not creative. 0.3 (not 0.2) — task wording needs
        // a little variety across faces.
        temperature: 0.3,
        // 5 sections × 3–4 tasks with detail + why. 2048 was NOT
        // enough: the morph-1 proof hit MAX_TOKENS at 2044 and the
        // JSON truncated mid-task (unparseable). A full 4-section
        // plan ran ~1800–2600 tokens; the 5th section (sleep,
        // 2026-11-15) adds ~450–650, so 4096 leaves real headroom.
        // Daily mode passes a smaller budget (3072).
        maxOutputTokens: opts?.maxOutputTokens ?? 4096,
        responseSchema: {
          type: "OBJECT",
          properties: {
            sections: {
              type: "ARRAY",
              items: {
                type: "OBJECT",
                properties: {
                  id: { type: "STRING", enum: ["skin", "diet", "exercise", "style", "sleep"] },
                  title: { type: "STRING" },
                  summary: { type: "STRING" },
                  whyForYou: { type: "STRING" },
                  tasks: {
                    type: "ARRAY",
                    items: {
                      type: "OBJECT",
                      properties: {
                        title: { type: "STRING" },
                        detail: { type: "STRING" },
                        frequency: { type: "STRING" },
                        whyYou: { type: "STRING" },
                        addresses: { type: "STRING" },
                        payoff: { type: "STRING" },
                        source: { type: "STRING" },
                      },
                      required: ["title", "detail", "frequency", "whyYou", "addresses"],
                    },
                  },
                },
                required: ["id", "title", "summary", "whyForYou", "tasks"],
              },
            },
            priority: { type: "ARRAY", items: { type: "STRING" } },
          },
          required: ["sections", "priority"],
        },
      },
    }),
  });
}

/** Strip markdown code fences if the model wraps the JSON despite responseMimeType. */
function cleanJson(text: string): string {
  const t = text.trim();
  const m = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return m && m[1] ? m[1] : t;
}

function extractText(data: unknown): string | null {
  if (typeof data !== "object" || data === null) return null;
  const candidates = (data as { candidates?: unknown }).candidates;
  if (!Array.isArray(candidates) || candidates.length === 0) return null;
  const content = (candidates[0] as { content?: unknown }).content;
  if (typeof content !== "object" || content === null) return null;
  const parts = (content as { parts?: unknown }).parts;
  if (!Array.isArray(parts) || parts.length === 0) return null;
  const text = (parts[0] as { text?: unknown }).text;
  return typeof text === "string" ? text : null;
}

function cleanStr(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.trim();
  return s.length > 0 ? s.slice(0, max) : null;
}

/**
 * Validate the model's JSON into sections + priority. Returns null
 * when the payload is unparseable, misses a section, has too few
 * tasks, or — the trace check — when NO task addresses the weakest
 * fixable signal. A null here fails the attempt and the ladder
 * retries with another model/key: a plan that ignores the weakest
 * region is not a plan, it is a miss.
 */
/** Exported for the harness (the route's validation is
 *  unit-testable without a live call). */
export interface PlanLadderOptions {
  systemPrompt?: string;
  maxOutputTokens?: number;
  parseOptions?: ParsePlanOptions;
  attemptTimeoutMs?: number;
  maxLeadKeys?: number;
  leadDeadline?: number;
}

export interface ParsePlanOptions {
  exactTasksPerSection?: number;
  minTasksTotal?: number;
  maxTasksTotal?: number;
  /** Hard personalization gates: a violating plan returns null
   *  and the ladder retries with another model/key. */
  gates?: PlanGates;
  bannedPatterns?: RegExp[];
}

export function parsePlan(
  rawText: string,
  weakest: SignalKey | null,
  options: ParsePlanOptions = {}
): { sections: AiSection[]; priority: SignalKey[] } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleanJson(rawText));
  } catch {
    return null;
  }
  if (typeof parsed !== "object" || parsed === null) return null;
  const obj = parsed as Record<string, unknown>;
  const rawSections = obj.sections;
  if (!Array.isArray(rawSections)) return null;

  const sections: AiSection[] = [];
  const seen = new Set<string>();
  let totalTasks = 0;
  let weakestAddressed = weakest === null;
  for (const raw of rawSections) {
    if (typeof raw !== "object" || raw === null) return null;
    const s = raw as Record<string, unknown>;
    const id = s.id;
    if (
      typeof id !== "string" ||
      !SECTION_IDS.includes(id as SectionId) ||
      seen.has(id)
    ) {
      return null;
    }
    seen.add(id);
    const title =
      cleanStr(s.title, 40) ?? SECTION_TITLES[id as SectionId];
    const summary = cleanStr(s.summary, 300) ?? "";
    const whyForYou = cleanStr(s.whyForYou, 300) ?? "";
    const rawTasks = s.tasks;
    if (
      !Array.isArray(rawTasks) ||
      rawTasks.length < MIN_TASKS_PER_SECTION ||
      (options.exactTasksPerSection !== undefined &&
        rawTasks.length !== options.exactTasksPerSection)
    ) {
      return null;
    }
    const tasks: AiTask[] = [];
    for (const rawTask of rawTasks) {
      if (typeof rawTask !== "object" || rawTask === null) return null;
      const tk = rawTask as Record<string, unknown>;
      const taskTitle = cleanStr(tk.title, 120);
      const detail = cleanStr(tk.detail, 400);
      const frequency = cleanStr(tk.frequency, 40);
      const whyYou = cleanStr(tk.whyYou, 300);
      const addresses = tk.addresses;
      const addressesOk =
        addresses === "general" ||
        (typeof addresses === "string" &&
          SIGNAL_KEYS.includes(addresses as SignalKey));
      if (!taskTitle || !detail || !frequency || !whyYou || !addressesOk) {
        return null;
      }
      if (weakest !== null && addresses === weakest) weakestAddressed = true;
      // Daily mode: the payoff + source pass through when present
      // (optional — weekly plans don't carry them, and the client
      // fills a missing payoff from its own map).
      const payoff = cleanStr(tk.payoff, 300);
      const source = cleanStr(tk.source, 120);
      tasks.push({
        title: taskTitle,
        detail,
        frequency,
        whyYou,
        addresses: addresses as SignalKey | "general",
        ...(payoff ? { payoff } : {}),
        ...(source ? { source } : {}),
      });
    }
    totalTasks += tasks.length;
    sections.push({ id: id as SectionId, title, summary, whyForYou, tasks });
  }
  // All 5 sections, enough tasks, and the weakest fixable signal
  // must be addressed by at least one task.
  if (
    seen.size !== 5 ||
    totalTasks < (options.minTasksTotal ?? MIN_TASKS_TOTAL) ||
    (options.maxTasksTotal !== undefined && totalTasks > options.maxTasksTotal)
  ) {
    return null;
  }
  if (!weakestAddressed) return null;
  if (options.gates && !validatePlanGates(sections, options.gates)) {
    return null;
  }
  if (options.bannedPatterns) {
    for (const section of sections) {
      for (const task of section.tasks) {
        const title = stripNegatedMentions(task.title);
        const detail = stripNegatedMentions(task.detail);
        if (options.bannedPatterns.some((re) => re.test(title) || re.test(detail))) {
          return null;
        }
      }
    }
  }

  const rawPriority = obj.priority;
  const priority: SignalKey[] = [];
  if (Array.isArray(rawPriority)) {
    for (const p of rawPriority) {
      if (
        typeof p === "string" &&
        SIGNAL_KEYS.includes(p as SignalKey) &&
        !priority.includes(p as SignalKey)
      ) {
        priority.push(p as SignalKey);
      }
    }
  }
  return { sections, priority };
}

type Attempt =
  | {
      ok: true;
      model: string;
      sections: AiSection[];
      priority: SignalKey[];
    }
  | {
      ok: false;
      quota: boolean;
      fatal: boolean;
      timedOut: boolean;
      unavailable: boolean;
      error: string;
    };

/**
 * One Gemini attempt: one model, one key, hard timeout. A quota error
 * (429) or a permission error (403) abandons the key — both are
 * key-level. A 503 abandons the MODEL (per-model capacity — another
 * key on the same model will 503 too). A timeout / malformed
 * response abandons the attempt only (the next model or key may
 * still answer).
 */
async function tryAttempt(
  model: string,
  apiKey: string,
  userText: string,
  weakest: SignalKey | null,
  timeoutMs: number,
  geminiOpts?: PlanLadderOptions
): Promise<Attempt> {
  try {
    const res = await callGemini(
      model,
      apiKey,
      userText,
      timeoutMs,
      geminiOpts
    );
    const body = await res.text();
    if (!res.ok) {
      return {
        ok: false,
        quota: isQuotaError(res.status, body),
        fatal: isPermissionError(res.status),
        timedOut: false,
        unavailable: isUnavailableError(res.status),
        error: `gemini ${res.status}`,
      };
    }
    let data: unknown;
    try {
      data = JSON.parse(body);
    } catch {
      return {
        ok: false,
        quota: false,
        fatal: false,
        timedOut: false,
        unavailable: false,
        error: "bad gemini json",
      };
    }
    const text = extractText(data);
    if (text === null) {
      return {
        ok: false,
        quota: false,
        fatal: false,
        timedOut: false,
        unavailable: false,
        error: "empty gemini reply",
      };
    }
    const parsed = parsePlan(text, weakest, geminiOpts?.parseOptions);
    if (parsed === null) {
      return {
        ok: false,
        quota: false,
        fatal: false,
        timedOut: false,
        unavailable: false,
        error: "unparseable plan (shape, task count, weakest-signal trace, or hard personalization gates)",
      };
    }
    return {
      ok: true,
      model,
      sections: parsed.sections,
      priority: parsed.priority,
    };
  } catch (err) {
    if (isTimeoutError(err)) {
      return {
        ok: false,
        quota: false,
        fatal: false,
        timedOut: true,
        unavailable: false,
        error: "timeout",
      };
    }
    return {
      ok: false,
      quota: false,
      fatal: false,
      timedOut: false,
      unavailable: false,
      error: "fetch failed",
    };
  }
}

type LadderResult =
  | {
      ok: true;
      model: string;
      sections: AiSection[];
      priority: SignalKey[];
    }
  | {
      ok: false;
      lastError: string;
      sawLeadQuota: boolean;
      deadlineHit: boolean;
    };

/**
 * The model ladder, shared by both modes: the LEAD model gets up
 * to MAX_FLASH_KEYS keys (a quota error (429) or permission error
 * (403) on a key abandons that key for the whole request — both
 * are key-level; two consecutive quota errors mean the lead
 * bucket is blown pool-wide for this minute — the keys share few
 * projects, proven in the slice-1 harness — so the loop stops
 * burning lead attempts and falls through). The FALLBACK model
 * gets one attempt on the first available key. A 503 abandons the
 * MODEL for the rest of the request (per-model capacity — another
 * key on the same model 503s too). A model that times out twice
 * in a row is skipped for the rest of the request. Nothing starts
 * past the deadline.
 *
 * Weekly leads with Flash (quality) and falls back to Lite;
 * daily leads with Lite (500 RPD — the daily workhorse) and
 * falls back to Flash. The response names the model actually
 * used, so a fallback is visible, never silent.
 */
async function runLadder(
  leadModel: string,
  fallbackModel: string,
  userText: string,
  weakest: SignalKey | null,
  keys: string[],
  keyOrder: number[],
  deadline: number,
  geminiOpts?: PlanLadderOptions
): Promise<LadderResult> {
  let lastError = "no attempt made";
  let sawLeadQuota = false;
  let consecutiveQuota = 0;
  let leadQuotaBlown = false;
  const modelTimeouts = new Map<string, number>();
  const skippedModels = new Set<string>();
  const unavailableModels = new Set<string>();
  const leadKeys = keyOrder.slice(0, geminiOpts?.maxLeadKeys ?? MAX_FLASH_KEYS);
  for (const ki of leadKeys) {
    if (leadQuotaBlown) break;
    const models = [leadModel].filter(
      (m) => !skippedModels.has(m) && !unavailableModels.has(m)
    );
    for (const model of models) {
      const remaining = Math.min(deadline, geminiOpts?.leadDeadline ?? deadline) - Date.now();
      if (remaining < 1_000) {
        return { ok: false, lastError, sawLeadQuota, deadlineHit: true };
      }
      const attempt = await tryAttempt(
        model,
        keys[ki],
        userText,
        weakest,
        Math.min(geminiOpts?.attemptTimeoutMs ?? ATTEMPT_TIMEOUT_MS, remaining),
        geminiOpts
      );
      if (attempt.ok) {
        return {
          ok: true,
          model: attempt.model,
          sections: attempt.sections,
          priority: attempt.priority,
        };
      }
      lastError = attempt.error;
      if (attempt.timedOut) {
        const n = (modelTimeouts.get(model) ?? 0) + 1;
        modelTimeouts.set(model, n);
        if (n >= 2) skippedModels.add(model);
      }
      if (attempt.unavailable) {
        // Per-model capacity — no point trying this model on
        // another key; the loop moves on (and the fallback gets
        // its turn).
        unavailableModels.add(model);
      }
      if (attempt.quota) {
        sawLeadQuota = true;
        consecutiveQuota += 1;
        keyCooldowns.set(ki, Date.now() + KEY_COOLDOWN_MS);
        if (consecutiveQuota >= 2) leadQuotaBlown = true;
        break; // key-level failure — next key (or fallback, if blown).
      }
      consecutiveQuota = 0;
      if (attempt.fatal) {
        keyCooldowns.set(ki, Date.now() + KEY_COOLDOWN_MS);
        break; // key-level failure — next key.
      }
    }
  }

  // Fallback: one attempt on the first available key.
  if (Date.now() < deadline - 1_000) {
    const fallbackKey =
      keyOrder.find((ki) => !isKeyCoolingDown(ki, Date.now())) ?? keyOrder[0];
    const attempt = await tryAttempt(
      fallbackModel,
      keys[fallbackKey],
      userText,
      weakest,
      Math.min(ATTEMPT_TIMEOUT_MS, deadline - Date.now()),
      geminiOpts
    );
    if (attempt.ok) {
      return {
        ok: true,
        model: attempt.model,
        sections: attempt.sections,
        priority: attempt.priority,
      };
    }
    lastError = attempt.error;
    if (attempt.quota || attempt.fatal) {
      keyCooldowns.set(fallbackKey, Date.now() + KEY_COOLDOWN_MS);
    }
  }
  return { ok: false, lastError, sawLeadQuota, deadlineHit: false };
}


/**
 * OpenRouter plan attempt: Qwen4 on the plan key, one repair,
 * Luna on the fallback key. Strict JSON schema where the
 * provider supports it; parsePlan gates remain authority either
 * way. Temperature 0.3 and a fixed seed for repeatability.
 * Returns null to run the Gemini ladder with the remaining
 * deadline (intake reserve preserved by the caller deadline).
 */
async function runOpenRouterPlan(
  userText: string,
  weakest: SignalKey | null,
  deadline: number,
  geminiOpts?: PlanLadderOptions
): Promise<LadderResult | null> {
  const routing = await aiRoutingForLane("plan");
  const schema = {
    type: "object",
    additionalProperties: false,
    required: ["sections", "priority"],
    properties: {
      sections: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["id", "title", "summary", "whyForYou", "tasks"],
          properties: {
            id: { type: "string", enum: SECTION_IDS },
            title: { type: "string" },
            summary: { type: "string" },
            whyForYou: { type: "string" },
            tasks: {
              type: "array",
              items: {
                type: "object",
                additionalProperties: false,
                required: [
                  "title",
                  "detail",
                  "frequency",
                  "whyYou",
                  "addresses",
                  "payoff",
                  "source",
                ],
                properties: {
                  title: { type: "string" },
                  detail: { type: "string" },
                  frequency: { type: "string" },
                  whyYou: { type: "string" },
                  addresses: {
                    type: "string",
                    enum: [...SIGNAL_KEYS, "general"],
                  },
                  payoff: { type: ["string", "null"] },
                  source: { type: ["string", "null"] },
                },
              },
            },
          },
        },
      },
      priority: {
        type: "array",
        items: { type: "string", enum: SIGNAL_KEYS },
      },
    },
  };
  const result = await completeOpenRouterLadder({
    job: "plan",
    routing,
    system: geminiOpts?.systemPrompt ?? SYSTEM_PROMPT,
    messages: [{ role: "user", content: userText }],
    json: true,
    jsonSchema: { name: "mewmax_plan", schema },
    temperature: 0.3,
    seed: 42,
    maxTokens: geminiOpts?.maxOutputTokens ?? 4096,
    timeoutMs: 15_000,
    deadline,
    validate: (text) => parsePlan(text, weakest, geminiOpts?.parseOptions),
  });
  if (!result) return null;
  return {
    ok: true,
    model: result.model,
    sections: result.value.sections,
    priority: result.value.priority,
  };
}

// ---------- Auth (same pattern as /api/weekly-plan and /api/score-ai) ----------

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

async function entitlementForToken(
  token: string
): Promise<{ userId: string; is_admin: boolean; is_premium: boolean } | null> {
  const admin = serviceClient();
  if (!admin) return null;
  try {
    const { data: userData } = await admin.auth.getUser(token);
    const uid = userData?.user?.id;
    if (!uid) return null;
    const { data: profile } = await admin
      .from("profiles")
      .select("is_admin, is_premium")
      .eq("id", uid)
      .single();
    // No profile row is a FREE user (like /api/score-ai) — and free
    // users are NOT entitled here, so the 403 below catches them.
    if (!profile) {
      return { userId: uid, is_admin: false, is_premium: false };
    }
    return {
      userId: uid,
      is_admin: Boolean(profile.is_admin),
      is_premium: Boolean(profile.is_premium),
    };
  } catch {
    return null;
  }
}

function bearer(req: NextRequest): string | null {
  const header = req.headers.get("authorization");
  return header?.startsWith("Bearer ") ? header.slice(7) : null;
}

// ---------- Request parsing ----------

function parseScored(entry: unknown): ScoredSignal | undefined {
  if (typeof entry !== "object" || entry === null) return undefined;
  const e = entry as Record<string, unknown>;
  const score =
    typeof e.score === "number" && Number.isFinite(e.score)
      ? clamp(e.score, 0, 100)
      : null;
  const reason = typeof e.reason === "string" ? e.reason.slice(0, 200) : "";
  // A null score WITH a reason is a real answer ("hair not visible")
  // — keep the entry so the prompt can say "not scored".
  if (score === null && reason.length === 0) return undefined;
  return { score, reason };
}

function parseBlend(b: Record<string, unknown>): BlendInput | null {
  const blend = b.blend;
  if (typeof blend !== "object" || blend === null) return null;
  const bl = blend as Record<string, unknown>;
  const criteriaRaw =
    typeof bl.criteria === "object" && bl.criteria !== null
      ? (bl.criteria as Record<string, unknown>)
      : null;
  if (!criteriaRaw) return null;
  const criteria: BlendInput["criteria"] = {};
  for (const key of [
    "skinQuality",
    "eyeArea",
    "hairFraming",
    "overallImpression",
    "photoQuality",
  ] as const) {
    const entry = parseScored(criteriaRaw[key]);
    if (entry) criteria[key] = entry;
  }
  // At least one face criterion must be scored, or there is nothing
  // to design from.
  const faceScored = [
    "skinQuality",
    "eyeArea",
    "hairFraming",
    "overallImpression",
  ].some(
    (k) =>
      criteria[k as keyof typeof criteria]?.score !== null &&
      criteria[k as keyof typeof criteria]?.score !== undefined
  );
  if (!faceScored) return null;

  let regions: BlendInput["regions"] = null;
  const regionsRaw = bl.regions;
  if (typeof regionsRaw === "object" && regionsRaw !== null) {
    regions = {};
    const rr = regionsRaw as Record<string, unknown>;
    for (const key of ["eyes", "midface", "lowerThird", "upperThird"] as const) {
      const entry = parseScored(rr[key]);
      if (entry) regions[key] = entry;
    }
  }
  let potential: BlendInput["potential"] = null;
  const pRaw = bl.potential;
  if (typeof pRaw === "object" && pRaw !== null) {
    const p = pRaw as Record<string, unknown>;
    potential = {
      value:
        typeof p.value === "number" && Number.isFinite(p.value)
          ? clamp(p.value, 0, 8)
          : null,
      reason: typeof p.reason === "string" ? p.reason.slice(0, 200) : "",
      headroom:
        typeof p.headroom === "number" && Number.isFinite(p.headroom)
          ? clamp(p.headroom, 0, 2)
          : null,
    };
  }
  const num = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? v : null;
  return {
    criteria,
    regions,
    potential,
    blendedPsl: num(bl.blendedPsl),
    gPart: num(bl.gPart),
    aPart: num(bl.aPart),
  };
}

/** Daily mode: parse the persona context (`day`). Defensive —
 *  every field is optional; a malformed `day` degrades the prompt
 *  (the persona block is omitted) instead of 400ing the build. */
function parseDayContext(raw: unknown): DayContextInput | null {
  if (typeof raw !== "object" || raw === null) return null;
  const d = raw as Record<string, unknown>;
  const num = (v: unknown): number | null =>
    typeof v === "number" && Number.isFinite(v) ? v : null;
  const str = (v: unknown, max: number): string | null =>
    typeof v === "string" && v.trim().length > 0
      ? v.trim().slice(0, max)
      : null;
  const perSection = (v: unknown): Partial<Record<SectionId, number>> => {
    const out: Partial<Record<SectionId, number>> = {};
    if (typeof v !== "object" || v === null) return out;
    const rec = v as Record<string, unknown>;
    for (const id of SECTION_IDS) {
      const n = num(rec[id]);
      if (n !== null) out[id] = clamp(n, 0, 1);
    }
    return out;
  };
  const adherenceRaw =
    typeof d.adherence === "object" && d.adherence !== null
      ? (d.adherence as Record<string, unknown>)
      : null;
  const missedRaw = Array.isArray(d.yesterdayMissed) ? d.yesterdayMissed : [];
  const yesterdayMissed: { sectionId: string; title: string }[] = [];
  for (const m of missedRaw.slice(0, 20)) {
    if (typeof m !== "object" || m === null) continue;
    const mm = m as Record<string, unknown>;
    const sectionId = str(mm.sectionId, 20);
    const title = str(mm.title, 120);
    if (sectionId && title) yesterdayMissed.push({ sectionId, title });
  }
  const yesterdayTasks = Array.isArray(d.yesterdayTasks)
    ? d.yesterdayTasks
        .filter((t): t is string => typeof t === "string")
        .map((t) => t.slice(0, 120))
        .slice(0, 30)
    : [];
  const checkinRaw =
    typeof d.checkin === "object" && d.checkin !== null
      ? (d.checkin as Record<string, unknown>)
      : null;
  const auditRaw =
    typeof d.audit === "object" && d.audit !== null
      ? (d.audit as Record<string, unknown>)
      : null;
  const auditMissed: Partial<Record<SectionId, number>> = {};
  if (typeof auditRaw?.missedBySection === "object" && auditRaw.missedBySection !== null) {
    const rec = auditRaw.missedBySection as Record<string, unknown>;
    for (const id of SECTION_IDS) {
      const n = num(rec[id]);
      if (n !== null) auditMissed[id] = Math.max(0, Math.floor(n));
    }
  }
  const weakestSection = str(d.weakestSection, 20);
  const meals: MealDaySummary[] = [];
  if (Array.isArray(d.meals)) {
    for (const rawMeal of d.meals.slice(0, 3)) {
      const parsed = parseMealSummary(rawMeal);
      // A summary with no meals or no day is not real logged food.
      if (parsed && parsed.meals >= 1 && /^\d{4}-\d{2}-\d{2}$/.test(parsed.day)) {
        meals.push({
          ...parsed,
          items: parsed.items?.map((i) => i.slice(0, 60)),
        });
      }
    }
  }
  return {
    journeyDay: num(d.journeyDay),
    journeyWeek: num(d.journeyWeek),
    phase: str(d.phase, 30),
    adherenceOverall:
      adherenceRaw !== null ? num(adherenceRaw.overall) : null,
    adherencePerSection: perSection(adherenceRaw?.perSection),
    yesterdayMissed,
    yesterdayTasks,
    weakestSection:
      weakestSection && SECTION_IDS.includes(weakestSection as SectionId)
        ? (weakestSection as SectionId)
        : null,
    checkin: checkinRaw
      ? {
          adherence: str(checkinRaw.adherence, 20),
          skinReaction: str(checkinRaw.skinReaction, 20),
          sleepQuality: str(checkinRaw.sleepQuality, 20),
          weightTrend: str(checkinRaw.weightTrend, 20),
          createdAt: str(checkinRaw.createdAt, 30),
        }
      : null,
    daysSinceScan: num(d.daysSinceScan),
    auditDone: auditRaw ? num(auditRaw.done) : null,
    auditTotal: auditRaw ? num(auditRaw.total) : null,
    auditMissedBySection: auditMissed,
    meals,
    coachSteer: str(d.coachSteer, 200),
    coachProfile: str(d.coachProfile, 8000),
  };
}

/** Daily mode: parse the protocol pool (`protocols`). Invalid
 *  entries are skipped, not fatal — the pool degrades. Capped so
 *  a long plan can't bloat the prompt. */
function parseProtocolPool(raw: unknown): ProtocolPoolEntryInput[] {
  if (!Array.isArray(raw)) return [];
  const out: ProtocolPoolEntryInput[] = [];
  for (const entry of raw.slice(0, MAX_PROTOCOL_ENTRIES)) {
    if (typeof entry !== "object" || entry === null) continue;
    const e = entry as Record<string, unknown>;
    const sectionId = e.sectionId;
    const title =
      typeof e.title === "string" && e.title.trim().length > 0
        ? e.title.trim().slice(0, 120)
        : null;
    const detail =
      typeof e.detail === "string" ? e.detail.trim().slice(0, 400) : "";
    const frequency =
      typeof e.frequency === "string" && e.frequency.trim().length > 0
        ? e.frequency.trim().slice(0, 40)
        : "daily";
    if (
      typeof sectionId !== "string" ||
      !SECTION_IDS.includes(sectionId as SectionId) ||
      !title
    ) {
      continue;
    }
    out.push({
      sectionId: sectionId as SectionId,
      title,
      detail,
      frequency,
      requiresHair: e.requiresHair === true,
      requiresBeard: e.requiresBeard === true,
      requiresGlasses: e.requiresGlasses === true,
    });
  }
  return out;
}

export async function POST(req: NextRequest) {
  const startedAt = Date.now();
  const deadline = startedAt + OVERALL_DEADLINE_MS;

  // Auth first: no token or an invalid token never reaches Gemini.
  // Pro-only: a valid free session gets a 403, not a plan.
  const token = bearer(req);
  if (!token) {
    return NextResponse.json(
      { ok: false, error: "unauthorized", detail: "missing bearer token" },
      { status: 401 }
    );
  }
  const ent = await entitlementForToken(token);
  if (!ent) {
    return NextResponse.json(
      { ok: false, error: "unauthorized", detail: "invalid token" },
      { status: 401 }
    );
  }
  if (!ent.is_premium && !ent.is_admin) {
    return NextResponse.json(
      { ok: false, error: "premium_required", detail: "AI-designed tasks are Pro only" },
      { status: 403 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { ok: false, error: "bad_request", detail: "body is not JSON" },
      { status: 400 }
    );
  }
  const b = (typeof body === "object" && body !== null ? body : {}) as Record<
    string,
    unknown
  >;
  const blend = parseBlend(b);
  if (!blend) {
    return NextResponse.json(
      {
        ok: false,
        error: "bad_request",
        detail: "blend (criteria + regions + potential) is required, with at least one scored face criterion",
      },
      { status: 400 }
    );
  }
  const geometry =
    typeof b.geometry === "object" && b.geometry !== null
      ? (b.geometry as Record<string, unknown>)
      : null;
  const quiz =
    typeof b.quiz === "object" && b.quiz !== null
      ? (b.quiz as Record<string, unknown>)
      : null;
  // Slice 4 — Coach customise: an optional user steer for this
  // rebuild ("more focus on skin"). Free text, capped — it goes
  // into the prompt verbatim, so it is length-bounded like the
  // other prompt inputs. Absent on the first design.
  const steer =
    typeof b.steer === "string" && b.steer.trim().length > 0
      ? b.steer.trim().slice(0, 200)
      : null;
  const coachProfile =
    typeof b.coachProfile === "string" && b.coachProfile.trim().length > 0
      ? b.coachProfile.trim().slice(0, 8000)
      : null;
  // The design language (whitelisted; null = English).
  const planLanguage = sanitisePlanLanguage(b.language);
  // DAILY MODE (the nightly build): mode "daily" designs
  // TOMORROW from the persona + the protocol pool. Absent or
  // anything else = the weekly design, exactly as before.
  const contextRaw =
    typeof b.context === "object" && b.context !== null
      ? (b.context as Record<string, unknown>)
      : null;
  const contextMeals: MealDaySummary[] = [];
  if (contextRaw && Array.isArray(contextRaw.meals)) {
    for (const rawMeal of contextRaw.meals.slice(0, 3)) {
      const parsed = parseMealSummary(rawMeal);
      if (parsed && parsed.meals >= 1) contextMeals.push(parsed);
    }
  }
  const adherenceRaw =
    contextRaw && typeof contextRaw.adherence === "object" && contextRaw.adherence !== null
      ? (contextRaw.adherence as Record<string, unknown>)
      : null;
  const planContext = contextRaw
    ? {
        meals: contextMeals,
        adherenceOverall:
          typeof adherenceRaw?.overall === "number" && Number.isFinite(adherenceRaw.overall)
            ? clamp(adherenceRaw.overall, 0, 1)
            : null,
      }
    : null;
  const isIntakeToday = b.mode === "intake-today";
  const isDaily = b.mode === "daily" || isIntakeToday;
  const reliabilityFirst = b.reliabilityFirst === true || isIntakeToday;
  let day = isDaily ? parseDayContext(b.day) : null;
  if (isDaily && !day && (coachProfile || steer)) {
    // Native sends the Coach Profile summary in day.coachProfile
    // and top-level; a missing day must not drop it.
    day = parseDayContext({ coachProfile, coachSteer: steer });
  } else if (isDaily && day) {
    if (
      coachProfile &&
      !(day.coachProfile ?? "").includes(coachProfile.slice(0, 120))
    ) {
      day.coachProfile = [day.coachProfile, coachProfile]
        .filter(Boolean)
        .join("\n")
        .slice(0, 8000);
    }
    if (steer && !day.coachSteer) day.coachSteer = steer;
  }
  // Same inputs the prompt builders gate on, so the printed HARD
  // EXCLUSIONS and the parsePlan enforcement can never diverge.
  const planGates = isDaily
    ? derivePlanGates(quiz, day?.coachProfile, day?.coachSteer, { language: planLanguage })
    : undefined;
  const protocols = isDaily
    ? parseProtocolPool(b.protocols).slice(
        0,
        isIntakeToday ? INTAKE_TODAY_PROTOCOL_CAP : MAX_PROTOCOL_ENTRIES
      )
    : [];

  const scores = signalScores(blend);
  const weakest = weakestFixable(scores);

  const keys = getApiKeys();
  const planOpenRouterReady =
    !openRouterKillSwitch() &&
    Boolean(openRouterJobKey("plan") || openRouterJobKey("fallback"));
  if (keys.length === 0 && !planOpenRouterReady) {
    return NextResponse.json(
      { ok: false, error: "ai_unavailable", detail: "no AI keys configured" },
      { status: 503 }
    );
  }

  const userText = isIntakeToday
    ? buildIntakeTodayUserText(blend, quiz, day, protocols, planLanguage)
    : isDaily
      ? buildDailyUserText(
          blend,
          geometry,
          quiz,
          day,
          protocols,
          planLanguage
        )
      : buildUserText(blend, geometry, quiz, steer, planLanguage, planContext, coachProfile);
  const now = Date.now();
  const keyOrder = orderedKeyIndexes(keys.length, now);

  // The ladder: weekly leads with Flash (quality) and falls back
  // to Lite; daily leads with Lite (500 RPD — the daily
  // workhorse) and falls back to Flash. Daily also passes its
  // own system prompt + output budget.
  const geminiOpts = isIntakeToday
    ? {
        systemPrompt: INTAKE_TODAY_SYSTEM_PROMPT,
        maxOutputTokens: INTAKE_TODAY_MAX_TOKENS,
        parseOptions: {
          exactTasksPerSection: INTAKE_TODAY_TASKS_PER_SECTION,
          minTasksTotal: INTAKE_TODAY_TASKS_PER_SECTION * 5,
          maxTasksTotal: INTAKE_TODAY_TASKS_PER_SECTION * 5,
          gates: planGates,
        },
        attemptTimeoutMs: INTAKE_TODAY_LEAD_ATTEMPT_MS,
        maxLeadKeys: 2,
        // Reserve real time for Flash fallback. Lite can use at
        // most the first part of the deadline, never all of it.
        leadDeadline: deadline - INTAKE_TODAY_FALLBACK_RESERVE_MS,
      }
    : isDaily
      ? {
          systemPrompt: DAILY_SYSTEM_PROMPT,
          maxOutputTokens: DAILY_MAX_TOKENS,
          parseOptions: { gates: planGates },
        }
      : { parseOptions: { gates: planGates } };
  // Qwen4 primary, Luna fallback, Gemini ladder behind. The
  // OpenRouter deadline preserves Gemini time: intake keeps its
  // full fallback reserve, other modes keep at least 15s.
  const openRouterDeadline = isIntakeToday
    ? Math.min(
        deadline - INTAKE_TODAY_FALLBACK_RESERVE_MS,
        startedAt + 20_000
      )
    : Math.min(deadline - 15_000, startedAt + 32_000);
  const openRouterResult =
    openRouterDeadline - Date.now() > 3_000
      ? await runOpenRouterPlan(
          userText,
          weakest,
          openRouterDeadline,
          geminiOpts
        )
      : null;
  const result: LadderResult =
    openRouterResult ??
    (keys.length === 0
      ? {
          ok: false,
          lastError: "openrouter unavailable and no gemini keys configured",
          sawLeadQuota: false,
          deadlineHit: false,
        }
      : isDaily || reliabilityFirst
        ? await runLadder(
            LITE_MODEL,
            FLASH_LEAD,
            userText,
            weakest,
            keys,
            keyOrder,
            deadline,
            geminiOpts
          )
        : await runLadder(
            FLASH_LEAD,
            LITE_MODEL,
            userText,
            weakest,
            keys,
            keyOrder,
            deadline,
            geminiOpts
          ));
  console.info(JSON.stringify({
    event: "plan_ai",
    mode: isIntakeToday ? "intake-today" : isDaily ? "daily" : "weekly",
    reliabilityFirst,
    ok: result.ok,
    model: result.ok ? result.model : null,
    error: result.ok ? null : result.lastError,
    latencyMs: Date.now() - startedAt,
  }));
  if (result.ok) {
    return NextResponse.json({
      ok: true,
      mode: isIntakeToday ? "intake-today" : isDaily ? "daily" : "weekly",
      model: result.model,
      sections: result.sections,
      priority: result.priority,
      weakestFixable: weakest,
      steer,
      language: planLanguage ?? "English",
      latencyMs: Date.now() - startedAt,
    });
  }

  return NextResponse.json(
    {
      ok: false,
      error: "ai_unavailable",
      detail: result.deadlineHit
        ? `deadline reached (last attempt: ${result.lastError})`
        : result.sawLeadQuota
          ? `${isDaily ? "lite" : "flash"} quota exhausted; ${isDaily ? "flash" : "lite"} also failed (${result.lastError})`
          : result.lastError,
    },
    { status: 503 }
  );
}
