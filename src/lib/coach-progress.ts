/**
 * Coach real progress record (Zayne, 2026-12-25).
 *
 * One pure builder shared by /api/support coach mode (native Coach
 * tab) and /api/coach (web Coach): PSL /8 is the ONLY score
 * reference — never an overall or criteria number out of 100 —
 * latest scan dated and compared with the previous scan, and
 * today's real routine ticks, water and meal tracking named as
 * they stand right now. The phone may send a bounded realtime
 * snapshot of today's exact fresh routine; the server validates
 * and caps it here and prefers it over the stored log.
 *
 * Imports carry .ts extensions: the Node fixture suite loads this
 * module directly (same rule as lib/score-view.ts).
 */
import { aiRegionDisplayScore, buildScoreView } from "./score-view.ts";
import { biasedPotential } from "./potential.ts";
import {
  formatMealSummary,
  mealSummaryKey,
  parseMealSummary,
  type MealDaySummary,
} from "./meal-foods.ts";
import type { FaceMeasurements } from "./types.ts";

const round1 = (v: number) => Math.round(v * 10) / 10;
const num = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) ? v : null;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/** Strip any out-of-100 score talk from stored free text before it
 *  reaches the Coach prompt — reasons stay, the number goes. */
function cleanText(raw: unknown, cap = 160): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\b\d+(?:\.\d+)?\s*\/\s*100\b/g, "")
    .replace(/\s{2,}/g, " ")
    .trim()
    .slice(0, cap);
}

// ------------------------------------------------------------------
// Realtime snapshot from the phone
// ------------------------------------------------------------------

export interface CoachSnapshotTask {
  title: string;
  section: string;
  time: string;
  done: boolean;
}

export interface CoachSnapshot {
  /** User-local day key YYYY-MM-DD. */
  date: string;
  timezone: string;
  tasks: CoachSnapshotTask[];
  waterMl: number | null;
  coachProfile?: string;
  planJob?: {
    status: "queued" | "running" | "succeeded" | "failed";
    intakeStatus: string;
    intentKind: string;
    startedAt: string;
    updatedAt: string;
    queuedOffline: boolean;
    phase?: string;
    todayReadyAt?: string | null;
    weeklyStatus?: string;
  } | null;
  meal: MealDaySummary | null;
  targets: {
    kcal: number | null;
    proteinG: number | null;
    carbsG: number | null;
    fatG: number | null;
    waterMl: number | null;
  } | null;
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Validate + cap a client snapshot. Anything malformed drops to
 *  null (server falls back to stored rows) — never throws. */
export function parseCoachSnapshot(raw: unknown): CoachSnapshot | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const date = typeof o.date === "string" && DAY_RE.test(o.date) ? o.date : null;
  if (!date) return null;
  const timezone =
    typeof o.timezone === "string" && o.timezone.length <= 64
      ? o.timezone.replace(/[^\w/+-]/g, "")
      : "";
  const tasks: CoachSnapshotTask[] = [];
  if (Array.isArray(o.tasks)) {
    for (const entry of o.tasks.slice(0, 80)) {
      if (typeof entry !== "object" || entry === null) continue;
      const t = entry as Record<string, unknown>;
      const title = cleanText(t.title, 120);
      if (!title) continue;
      tasks.push({
        title,
        section: cleanText(t.section, 40),
        time: cleanText(t.time, 20),
        done: t.done === true,
      });
    }
  }
  const water = num(o.waterMl);
  const mealRaw =
    typeof o.meal === "object" && o.meal !== null
      ? parseMealSummary({ ...(o.meal as Record<string, unknown>), day: date })
      : null;
  let targets: CoachSnapshot["targets"] = null;
  if (typeof o.targets === "object" && o.targets !== null) {
    const t = o.targets as Record<string, unknown>;
    const cap = (v: unknown, hi: number) => {
      const n = num(v);
      return n === null || n <= 0 ? null : Math.round(clamp(n, 0, hi));
    };
    targets = {
      kcal: cap(t.kcal, 10000),
      proteinG: cap(t.proteinG, 1000),
      carbsG: cap(t.carbsG, 2000),
      fatG: cap(t.fatG, 1000),
      waterMl: cap(t.waterMl, 10000),
    };
    if (Object.values(targets).every((v) => v === null)) targets = null;
  }
  return {
    date,
    timezone,
    tasks,
    waterMl: water === null ? null : Math.round(clamp(water, 0, 10000)),
    meal: mealRaw && mealRaw.meals >= 1 ? mealRaw : null,
    targets,
    coachProfile: typeof o.coachProfile === "string" ? o.coachProfile.replace(/\b\d+(?:\.\d+)?\s*\/\s*100\b/g, "").slice(0, 8000) || undefined : undefined,
    planJob: (() => {
      const j = typeof o.planJob === "object" && o.planJob !== null ? o.planJob as Record<string, unknown> : null;
      if (!j || !["queued","running","succeeded","failed"].includes(String(j.status))) return null;
      const iso = (v: unknown) => typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : "";
      return {
        status: j.status as "queued" | "running" | "succeeded" | "failed",
        intakeStatus: cleanText(j.intakeStatus, 32),
        intentKind: cleanText(j.intentKind, 32),
        startedAt: iso(j.startedAt),
        updatedAt: iso(j.updatedAt),
        queuedOffline: j.queuedOffline === true,
        phase: cleanText(j.phase, 40),
        todayReadyAt: iso(j.todayReadyAt) || null,
        weeklyStatus: cleanText(j.weeklyStatus, 20),
      };
    })(),
  };
}

// ------------------------------------------------------------------
// Scan PSL extraction
// ------------------------------------------------------------------

export interface CoachScanRow {
  created_at?: string | null;
  measurements?: unknown;
  quiz?: unknown;
}

interface AiScoresLike {
  blendedPsl?: unknown;
  potential?: { value?: unknown; reason?: unknown } | null;
  criteria?: Record<string, { score?: unknown; reason?: unknown } | null> | null;
  regions?: Record<string, { score?: unknown; reason?: unknown } | null> | null;
}

export interface ScanPslRead {
  date: string;
  psl: number;
  potential: number | null;
  weakestCause: string | null;
  strongestAsset: string | null;
  regionLine: string | null;
}

const CRITERIA_LABELS: Record<string, string> = {
  boneStructure: "bone structure",
  harmony: "harmony",
  facialLeanness: "facial leanness",
  skinQuality: "skin quality",
  eyeArea: "eye area",
  hairFraming: "hair framing",
};

const REGION_LABELS: Record<string, string> = {
  eyes: "Eyes",
  midface: "Midface",
  lowerThird: "Lower Third",
  upperThird: "Upper Third",
};

/**
 * The PSL read for one stored scan: the stored AI blended PSL when
 * present (the number the app shows), else the deterministic
 * score-view derivation from real measurements. Null when neither
 * exists — never invented, never an out-of-100 substitute.
 */
export function scanPslRead(scan: CoachScanRow): ScanPslRead | null {
  const date =
    typeof scan.created_at === "string" ? scan.created_at.slice(0, 10) : "";
  if (!DAY_RE.test(date)) return null;
  const m = (scan.measurements ?? null) as
    | (FaceMeasurements & { aiScores?: AiScoresLike | null })
    | null;
  const ai = m?.aiScores ?? null;
  const blended = num(ai?.blendedPsl);

  let psl: number | null = null;
  let potential: number | null = null;
  let regionLine: string | null = null;

  if (blended !== null && blended > 0 && blended <= 8) {
    psl = round1(blended);
    const rawPotential = num(ai?.potential?.value);
    potential =
      rawPotential !== null && rawPotential > 0
        ? round1(biasedPotential(clamp(rawPotential, 0.5, 8), psl))
        : null;
    const regionBits: string[] = [];
    for (const [key, label] of Object.entries(REGION_LABELS)) {
      const score = num(ai?.regions?.[key]?.score);
      if (score !== null) {
        regionBits.push(`${label} ${aiRegionDisplayScore(clamp(score, 0, 100)).toFixed(1)}`);
      }
    }
    if (regionBits.length) regionLine = regionBits.join(" · ");
  } else if (m?.landmarksDetected && m.skin) {
    try {
      const qg = (scan.quiz as { gender?: unknown } | null)?.gender;
      const view = buildScoreView(
        m,
        qg === "female" ? "female" : qg === "male" ? "male" : undefined
      );
      psl = view.psl.display;
      potential = view.potential.display;
      regionLine = view.regions
        .map((r) => `${r.label} ${r.display.toFixed(1)}`)
        .join(" · ");
    } catch {
      return null;
    }
  }
  if (psl === null) return null;

  // Qualitative cause/asset from the AI criteria — labels and
  // stored reasons only, the criteria numbers never reach Coach.
  let weakestCause: string | null = null;
  let strongestAsset: string | null = null;
  const criteria = ai?.criteria ?? null;
  if (criteria) {
    const scored = Object.entries(CRITERIA_LABELS)
      .map(([key, label]) => ({
        label,
        score: num(criteria[key]?.score),
        reason: cleanText(criteria[key]?.reason),
      }))
      .filter((c): c is { label: string; score: number; reason: string } =>
        c.score !== null
      )
      .sort((a, b) => a.score - b.score);
    if (scored.length) {
      const weak = scored[0];
      const strong = scored[scored.length - 1];
      weakestCause = weak.reason
        ? `${weak.label} — ${weak.reason}`
        : weak.label;
      if (strong.label !== weak.label) {
        strongestAsset = strong.reason
          ? `${strong.label} — ${strong.reason}`
          : strong.label;
      }
    }
  }

  return { date, psl, potential, weakestCause, strongestAsset, regionLine };
}

function daysBetween(a: string, b: string): number {
  const ms = Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`);
  return Math.round(ms / 86_400_000);
}

const signed = (v: number) => `${v > 0 ? "+" : ""}${round1(v).toFixed(1)}`;

// ------------------------------------------------------------------
// Progress record
// ------------------------------------------------------------------

export interface CoachLogRow {
  day: string;
  answers?: Record<string, unknown> | null;
  habits?: Record<string, boolean> | null;
  water_ml?: number | null;
  calories?: number | null;
  weight_kg?: number | null;
}

/** daily_logs.answers key holding the complete routine snapshot
 *  the phone persists for that day (Routine and Coach both write
 *  it). This is the exact dynamic task universe for the day, any
 *  count. Stored habits keys are only touched keys and must never
 *  be treated as the universe. */
export const routineSnapshotKey = (day: string) =>
  `routine_snapshot_${day}`;

/** Validate the persisted complete routine snapshot for one log
 *  row. JSON string per native contract, object tolerated. Date
 *  must match the row day, tasks must be non-empty. Malformed
 *  drops to null, never throws. */
export function parsePersistedRoutineSnapshot(
  log: CoachLogRow | undefined,
  expectedDay: string
): CoachSnapshot | null {
  if (!log || log.day !== expectedDay) return null;
  const raw = (log.answers ?? {})[routineSnapshotKey(expectedDay)];
  let value: unknown = raw;
  if (typeof raw === "string") {
    if (!raw || raw.length > 30000) return null;
    try {
      value = JSON.parse(raw);
    } catch {
      return null;
    }
  }
  if (typeof value !== "object" || value === null) return null;
  const updatedAt = (value as Record<string, unknown>).updatedAt;
  if (
    updatedAt !== undefined &&
    (typeof updatedAt !== "string" || Number.isNaN(Date.parse(updatedAt)))
  ) {
    return null;
  }
  const parsed = parseCoachSnapshot(value);
  if (!parsed || parsed.date !== expectedDay || parsed.tasks.length === 0) {
    return null;
  }
  return parsed;
}

export interface CoachProgressInput {
  /** Scans newest first. */
  scans: CoachScanRow[];
  /** Daily logs newest first. */
  logs: CoachLogRow[];
  snapshot: CoachSnapshot | null;
  checkin?: {
    week?: unknown;
    adherence?: unknown;
    skin_reaction?: unknown;
    sleep_quality?: unknown;
    weight_trend?: unknown;
  } | null;
  checkinCount?: number | null;
  /** Server date fallback when no snapshot/log date exists. */
  fallbackDate: string;
}

function mealFromLog(log: CoachLogRow | undefined): MealDaySummary | null {
  if (!log) return null;
  const summary = parseMealSummary((log.answers ?? {})[mealSummaryKey(log.day)]);
  return summary && summary.meals >= 1 ? { ...summary, day: log.day } : null;
}

/**
 * The REAL PROGRESS RECORD block. Every number is a stored or
 * snapshot fact; missing data is said plainly. No out-of-100
 * score appears anywhere in the output.
 */
export function buildCoachProgressRecord(input: CoachProgressInput): string {
  const lines: string[] = ["REAL PROGRESS RECORD (quote only these facts):"];
  const directSnapshot = input.snapshot;
  const todayKey =
    directSnapshot?.date ?? input.logs[0]?.day ?? input.fallbackDate;
  const todayLogEarly = input.logs.find((l) => l.day === todayKey);
  // Exact task universe order: direct fresh phone snapshot, then
  // the complete routine snapshot persisted for the same day,
  // only then the partial habits guard below. Count is dynamic,
  // whatever today's real list holds.
  const persistedSnapshot =
    directSnapshot && directSnapshot.tasks.length > 0
      ? null
      : parsePersistedRoutineSnapshot(todayLogEarly, todayKey);
  const snapshot: CoachSnapshot | null =
    directSnapshot && directSnapshot.tasks.length > 0
      ? directSnapshot
      : persistedSnapshot
        ? {
            ...persistedSnapshot,
            waterMl: directSnapshot?.waterMl ?? persistedSnapshot.waterMl,
            meal: directSnapshot?.meal ?? persistedSnapshot.meal,
            targets: directSnapshot?.targets ?? persistedSnapshot.targets,
            coachProfile: directSnapshot?.coachProfile,
            planJob: directSnapshot?.planJob,
          }
        : directSnapshot;
  lines.push(
    `- Current local date: ${todayKey}${snapshot?.timezone ? ` (${snapshot.timezone})` : ""}.`
  );

  const job = snapshot?.planJob;
  if (job) {
    const firstPlan = job.intakeStatus === "building" || job.intakeStatus === "audit_ready";
    if (job.status === "queued" || job.status === "running") {
      lines.push(`- PLAN JOB STATUS: ${job.queuedOffline ? "QUEUED OFFLINE" : "BUILDING NOW"}${job.startedAt ? `, started ${job.startedAt}` : ""}. Intake status ${job.intakeStatus || "unknown"}. ${firstPlan ? "This is the first personal plan. Any older plan and its tasks are NOT final and must never be described as built or locked." : "The current plan stays until the replacement is ready."} Coach will message when it is ready. Never invent a percent or stage.`);
    } else if (job.status === "succeeded") {
      const refining = job.weeklyStatus === "queued" || job.weeklyStatus === "running";
      lines.push(`- PLAN JOB STATUS: TODAY READY${job.todayReadyAt ? ` since ${job.todayReadyAt}` : ""}. Today's visible plan is final and usable now.${refining ? " Weekly anchors are still refining in the background; that never blocks today, so never say today is still building." : job.weeklyStatus === "failed" ? " Background weekly refinement needs a later retry; today stays valid." : ""} Intake status ${job.intakeStatus || "unknown"}.`);
    } else {
      lines.push(`- PLAN JOB STATUS: FAILED${job.updatedAt ? ` at ${job.updatedAt}` : ""}. Intake status ${job.intakeStatus || "unknown"}. Say it needs another try. Never claim the new plan is built.`);
    }
  }

  // Scans: latest dated, compared with the previous dated scan.
  const reads = input.scans
    .map(scanPslRead)
    .filter((r): r is ScanPslRead => r !== null);
  const latest = reads[0] ?? null;
  const previous = reads[1] ?? null;
  if (latest) {
    lines.push(
      `- Latest scan ${latest.date}: PSL ${latest.psl.toFixed(1)}/8${latest.potential !== null ? `, Potential ${latest.potential.toFixed(1)}/8` : ""}.`
    );
    if (latest.regionLine) {
      lines.push(`  Region PSL reads: ${latest.regionLine} (all /8).`);
    }
    if (latest.weakestCause) {
      lines.push(`  Weakest fixable cause: ${latest.weakestCause}.`);
    }
    if (latest.strongestAsset) {
      lines.push(`  Strongest asset: ${latest.strongestAsset}.`);
    }
    if (previous) {
      const gap = daysBetween(previous.date, latest.date);
      const potentialDelta =
        latest.potential !== null && previous.potential !== null
          ? `, Potential ${signed(latest.potential - previous.potential)}`
          : "";
      lines.push(
        `- Previous scan ${previous.date}: PSL ${previous.psl.toFixed(1)}/8${previous.potential !== null ? `, Potential ${previous.potential.toFixed(1)}/8` : ""}. Change over ${gap} day${gap === 1 ? "" : "s"}: PSL ${signed(latest.psl - previous.psl)}${potentialDelta}.`
      );
    } else {
      lines.push(
        "- No older scan on file, so there is no scan-to-scan comparison yet. Say that plainly instead of inventing progress."
      );
    }
  } else {
    lines.push("- Latest scan: none on file with a PSL read.");
  }

  // Today: direct snapshot, then persisted complete snapshot,
  // only then partial stored habits with no total.
  const todayLog = todayLogEarly ?? input.logs[0];
  if (snapshot && snapshot.tasks.length > 0) {
    const done = snapshot.tasks.filter((t) => t.done);
    const unticked = snapshot.tasks.filter((t) => !t.done);
    const name = (t: CoachSnapshotTask) =>
      `${t.title}${t.section ? ` (${t.section}${t.time ? `, ${t.time}` : ""})` : t.time ? ` (${t.time})` : ""}`;
    lines.push(
      `- Today routine ${snapshot.date}: ${done.length}/${snapshot.tasks.length} ticked.`
    );
    lines.push(
      `  Ticked: ${done.length ? done.map(name).join("; ") : "nothing yet"}.`
    );
    lines.push(
      `  Not ticked yet: ${unticked.length ? unticked.map(name).join("; ") : "nothing — today is fully ticked"}.`
    );
  } else if (todayLog?.habits && Object.keys(todayLog.habits).length > 0) {
    // Stored habits contain only keys the phone has touched. They
    // are a partial tick log, never today's full task universe:
    // quoting ticked/total from these keys once made Coach claim
    // "2 unticked" against a real 0/20 Routine (Zayne, 2026-12-25).
    // Name only what is recorded and forbid any total until the
    // phone sends its realtime snapshot of the exact fresh list.
    const entries = Object.entries(todayLog.habits).filter(
      ([k]) => k !== "__freeze"
    );
    const titleOf = (key: string) =>
      cleanText(key.includes(":") ? key.slice(key.indexOf(":") + 1) : key, 120);
    const ticked = entries.filter(([, v]) => v === true).map(([k]) => titleOf(k));
    const unticked = entries.filter(([, v]) => v !== true).map(([k]) => titleOf(k));
    lines.push(
      `- Today routine ${todayLog.day}: PARTIAL stored tick log only. The full task list and total are NOT in this record. Never state a ticked total, an unticked total, or that only a named number of tasks remain.`
    );
    lines.push(
      `  Recorded ticked: ${ticked.length ? ticked.join("; ") : "none recorded"}.`
    );
    lines.push(
      `  Recorded unticked: ${unticked.length ? unticked.join("; ") : "none recorded"}. These recorded names are not the whole list.`
    );
    lines.push(
      "  If asked how many to-dos they have or what remains, say the full live list is in Routine and name only the recorded tasks above as recorded, never as the total."
    );
  } else {
    lines.push(
      `- Today routine ${todayKey}: no tick record yet today. Do not invent task names or counts.`
    );
  }

  // Water + meals: snapshot first, then today's stored log, then
  // the most recent logged meal day (labelled with its date).
  const waterMl = snapshot?.waterMl ?? num(todayLog?.water_ml);
  const waterTarget = snapshot?.targets?.waterMl ?? null;
  lines.push(
    `- Water today: ${waterMl !== null ? `${waterMl}ml` : "not logged"}${waterTarget ? ` of ${waterTarget}ml target` : ""}.`
  );

  const meal =
    snapshot?.meal ??
    mealFromLog(todayLog?.day === todayKey ? todayLog : undefined) ??
    input.logs.map(mealFromLog).find((m) => m !== null) ??
    null;
  if (meal) {
    lines.push(`- ${formatMealSummary(meal)}`);
    const t = snapshot?.targets;
    if (t && meal.day === todayKey) {
      const bits: string[] = [];
      if (t.kcal) bits.push(`kcal ${meal.kcal}/${t.kcal}`);
      if (t.proteinG) bits.push(`protein ${meal.proteinG}g/${t.proteinG}g`);
      if (t.carbsG) bits.push(`carbs ${meal.carbsG}g/${t.carbsG}g`);
      if (t.fatG) bits.push(`fat ${meal.fatG}g/${t.fatG}g`);
      if (bits.length) lines.push(`  Against today's targets: ${bits.join(" · ")}.`);
    }
    if (meal.day !== todayKey) {
      lines.push(
        "  That meal log is not from today — never present it as today's intake."
      );
    }
  } else {
    lines.push("- Meal tracking today: nothing logged yet. Never invent food or macros.");
  }

  const weight = num(todayLog?.weight_kg);
  if (weight !== null) lines.push(`- Latest logged weight: ${weight}kg (${todayLog?.day}).`);

  if (input.checkin) {
    const c = input.checkin;
    lines.push(
      `- Latest weekly check-in${c.week !== undefined ? ` (week ${String(c.week)})` : ""}: adherence ${String(c.adherence ?? "unknown")}, skin ${String(c.skin_reaction ?? "unknown")}, sleep ${String(c.sleep_quality ?? "unknown")}, weight trend ${String(c.weight_trend ?? "unknown")}${input.checkinCount ? `. Total check-ins banked: ${input.checkinCount}` : ""}.`
    );
  }

  if (snapshot?.coachProfile) {
    lines.push("- Your Coach Profile, shared and editable by the user. Use these exact answers, respect limits, and never claim hidden facts:");
    lines.push(snapshot.coachProfile);
  }

  return lines.join("\n");
}

/** Prompt rules that bind Coach replies to the record above. */
export const COACH_PROGRESS_RULES = `REAL PROGRESS RULES (override any demo or habit)
- PSL out of 8 is the ONLY score reference. Never quote an overall score out of 100, a criteria score out of 100, or any trait number out of 100. Trait causes are named in words; region reads are PSL /8 only.
- When progress or the plan comes up, use the REAL PROGRESS RECORD: latest scan date with PSL and Potential, the previous scan date and the exact change when one exists, and today's ticked count.
- Name the real unticked tasks from the record when today, the plan or progress is discussed. Never substitute generic non-negotiables or invented tasks for the named unticked list.
- Task totals are exact only when the record gives a ticked count from a complete routine snapshot, direct or persisted for that day. A PARTIAL stored tick log has no total: never say only N tasks, N unticked, or N left from recorded names, and never present recorded unticked names as the whole remaining list. Say the full live list is in Routine.
- Plan job truth overrides old plan rows: if PLAN JOB STATUS says BUILDING NOW or QUEUED OFFLINE, answer that today is building or queued, old plan is not final for a first personal plan, and you will message when ready. Never say built, locked or active for that new plan. If TODAY READY, today is built and usable even while weekly anchors refine in the background; never say today is still building. If FAILED, say it needs another try.
- Meal and water worth comes from the logged record only: calories, protein, carbs, fat, sodium, fibre and water as logged, against targets only when the record shows targets. A partial meal log is partial, never under-eating.`;

