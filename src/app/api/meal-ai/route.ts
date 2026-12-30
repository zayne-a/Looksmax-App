// MewMax meal tracker — photo/label/barcode nutrition, web half.
//
// Three modes, one rule: AI only IDENTIFIES, nutrients are always
// computed deterministically (src/lib/meal-foods.ts, the label's own
// printed numbers, or Open Food Facts). No fake fallback anywhere:
// unconfigured keys, unreadable labels, unknown barcodes and exhausted
// quota all fail LOUD with a named error.
//
// Dedicated MEAL_GEMINI_API_KEYS / MEAL_GEMINI_API_KEY take priority.
// Until they are set, exactly one existing main-pool key (the last
// deduped key, deterministically) is borrowed, so meal traffic can
// affect at most one face-scan project. Barcode mode uses no AI.
//
// Photo transport: R2 direct (mealKey from /api/meal-upload-url,
// fetched server-side, object ALWAYS deleted after the request —
// privacy, meal photos are never kept) or base64 photoBase64
// fallback. Ownership is proven from the key prefix
// meals/<userId>/<mealRequestId>/ before any fetch or delete.
//
// Cost guards: premium/admin only, 6 photo analyses per user per day
// (persisted best-effort in daily_logs.answers[meal_ai_count_<day>]
// plus an in-memory counter), and an in-memory per-user photo-hash
// cache so re-submitting the same photo is free.

import { createHash } from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import {
  MEAL_FOODS,
  computeMeal,
  mealAiCountKey,
  reconcileNutrientBlock,
  validateMealItems,
  type Nutrients,
} from "@/lib/meal-foods";
import { hedgedAttempts } from "@/lib/gemini-hedge";
import {
  cloudflareReadiness,
  deleteR2Object,
  fetchR2ObjectBase64,
  isValidMealKey,
} from "@/lib/cloudflare-edge";
import { aiRoutingForLane } from "@/lib/ai-routing";
import {
  completeOpenRouterLadder,
  modelChoiceForJob,
  openRouterJobKey,
  openRouterKillSwitch,
  type AiRoutingConfig,
} from "@/lib/openrouter";
import {
  MEAL_FALLBACK_MODEL,
  MEAL_LEAD_MODEL,
  selectMealKeys,
  type MealKeySelection,
} from "@/lib/meal-ai-config";

export const maxDuration = 60;

const DAILY_PHOTO_CAP = 6;
const MAX_PHOTO_CHARS = 4_000_000;
/** R2 object byte cap: the same budget as base64 (chars x 3/4). */
const MAX_MEAL_PHOTO_BYTES = Math.floor((MAX_PHOTO_CHARS * 3) / 4);
const ATTEMPT_TIMEOUT_MS = 30_000;
const MAX_KEYS_PER_REQUEST = 4;
const KEY_COOLDOWN_MS = 60_000;
const KEY_DEAD_COOLDOWN_MS = 10 * 60_000;
// NativeMode speed method: with dedicated keys, the next healthy key
// joins after 4s; first quality-gated reply wins and aborts losers.
// With the borrowed single key there is no hedge: smartest model
// first, older Flash only if that attempt fails.
const HEDGE_STAGGER_MS = 4_000;
const OVERALL_DEADLINE_MS = 45_000;
const CACHE_MAX_ENTRIES = 200;
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const MIME_TYPES = ["image/jpeg", "image/png", "image/webp"];

function err(error: string, detail: string, status: number): NextResponse {
  // Structured error: `error` and `code` carry the same machine
  // code (score routes use `code`, meal clients read `error`).
  return NextResponse.json(
    { ok: false, error, code: error, detail },
    { status, headers: { "Cache-Control": "no-store" } }
  );
}

// ---------- Auth / entitlement (same shape as /api/coach, /api/score-ai) ----------

function serviceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

type Admin = NonNullable<ReturnType<typeof serviceClient>>;

async function entitlementForToken(
  admin: Admin,
  tok: string
): Promise<{ userId: string; is_admin: boolean; is_premium: boolean } | null> {
  try {
    const { data: userData } = await admin.auth.getUser(tok);
    const uid = userData?.user?.id;
    if (!uid) return null;
    const { data: profile } = await admin
      .from("profiles")
      .select("is_admin, is_premium")
      .eq("id", uid)
      .single();
    if (!profile) return null;
    return {
      userId: uid,
      is_admin: Boolean(profile.is_admin),
      is_premium: Boolean(profile.is_premium),
    };
  } catch {
    return null;
  }
}

// ---------- Meal keys: dedicated first, else one borrowed key ----------

function getMealKeySelection(): MealKeySelection {
  return selectMealKeys(process.env);
}

/** Cooldowns are per source + key index + model: a 3.8 quota wall
 *  must not block the 3.6 fallback bucket on the same project. */
const keyCooldowns = new Map<string, number>();
let keyCursor = 0;

function cooldownId(selection: MealKeySelection, index: number, model: string) {
  return `${selection.source}:${index}:${model}`;
}

function orderedKeyIndexes(
  selection: MealKeySelection,
  model: string
): number[] {
  const now = Date.now();
  const count = selection.keys.length;
  if (count === 0) return [];
  if (selection.source === "shared-one") {
    return (keyCooldowns.get(cooldownId(selection, 0, model)) ?? 0) <= now
      ? [0]
      : [];
  }
  const start = keyCursor % count;
  keyCursor += 1;
  const rotated = Array.from({ length: count }, (_, i) => (start + i) % count);
  return rotated
    .filter((i) => (keyCooldowns.get(cooldownId(selection, i, model)) ?? 0) <= now)
    .slice(0, MAX_KEYS_PER_REQUEST);
}

// ---------- Daily photo cap + photo cache (in-memory layer) ----------

/** `${userId}:${day}` → analyses reserved this process lifetime. */
const memoryCounts = new Map<string, number>();

interface CacheEntry {
  at: number;
  payload: Record<string, unknown>;
}
/** sha256(userId + mode + photo) → successful response payload. */
const photoCache = new Map<string, CacheEntry>();

function cacheGet(hash: string): Record<string, unknown> | null {
  const hit = photoCache.get(hash);
  if (!hit) return null;
  if (Date.now() - hit.at > CACHE_TTL_MS) {
    photoCache.delete(hash);
    return null;
  }
  return hit.payload;
}

function cacheSet(hash: string, payload: Record<string, unknown>): void {
  if (photoCache.size >= CACHE_MAX_ENTRIES) {
    // Evict oldest-inserted entries until there is room.
    for (const key of photoCache.keys()) {
      photoCache.delete(key);
      if (photoCache.size < CACHE_MAX_ENTRIES) break;
    }
  }
  photoCache.set(hash, { at: Date.now(), payload });
}

/**
 * Reserve one photo analysis against today's cap. The persisted count
 * lives in daily_logs.answers[meal_ai_count_<day>] as a string (answers
 * is Record<string,string> client-side); the effective count is the
 * max of persisted and in-memory, so a warm instance never undercounts
 * and a cold one still sees yesterday's writes. Persistence is
 * best-effort: a failed write never blocks the analysis, the
 * in-memory counter still caps this instance. Returns the new count,
 * or null when the cap is already reached.
 */
async function reservePhotoSlot(
  admin: Admin,
  userId: string,
  day: string
): Promise<number | null> {
  const memKey = `${userId}:${day}`;
  const countKey = mealAiCountKey(day);
  let persisted = 0;
  let existing: Record<string, unknown> | null = null;
  try {
    const { data } = await admin
      .from("daily_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("day", day)
      .maybeSingle();
    existing = (data as Record<string, unknown> | null) ?? null;
    const answers = (existing?.answers ?? {}) as Record<string, unknown>;
    const raw = answers[countKey];
    const n = typeof raw === "string" ? parseInt(raw, 10) : Number(raw);
    if (Number.isFinite(n) && n > 0) persisted = Math.floor(n);
  } catch {
    // Read failure: fall back to the in-memory count alone.
  }
  const current = Math.max(persisted, memoryCounts.get(memKey) ?? 0);
  if (current >= DAILY_PHOTO_CAP) return null;
  const next = current + 1;
  memoryCounts.set(memKey, next);
  // Persist best-effort, preserving every other field on the row.
  try {
    const answers = {
      ...((existing?.answers as Record<string, unknown> | undefined) ?? {}),
      [countKey]: String(next),
    };
    await admin.from("daily_logs").upsert(
      {
        user_id: userId,
        day,
        answers,
        habits: existing?.habits ?? {},
        water_ml: existing?.water_ml ?? 0,
        calories: existing?.calories ?? null,
        weight_kg: existing?.weight_kg ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,day" }
    );
  } catch {
    // Best effort only — see docstring.
  }
  return next;
}

/** Give a reserved slot back when the SERVICE failed (AI
 *  unavailable / unreadable reply) — the user got no analysis, so
 *  it must not eat one of today's 6. An honest "no food recognised"
 *  still counts: the analysis ran. Best-effort, like the reserve. */
async function releasePhotoSlot(
  admin: Admin,
  userId: string,
  day: string,
  reservedCount: number
): Promise<void> {
  const memKey = `${userId}:${day}`;
  if (memoryCounts.get(memKey) === reservedCount) {
    memoryCounts.set(memKey, Math.max(0, reservedCount - 1));
  }
  try {
    const countKey = mealAiCountKey(day);
    const { data } = await admin
      .from("daily_logs")
      .select("*")
      .eq("user_id", userId)
      .eq("day", day)
      .maybeSingle();
    const existing = (data as Record<string, unknown> | null) ?? null;
    if (!existing) return;
    const answers = {
      ...((existing.answers as Record<string, unknown> | undefined) ?? {}),
      [countKey]: String(Math.max(0, reservedCount - 1)),
    };
    await admin.from("daily_logs").upsert(
      {
        user_id: userId,
        day,
        answers,
        habits: existing.habits ?? {},
        water_ml: existing.water_ml ?? 0,
        calories: existing.calories ?? null,
        weight_kg: existing.weight_kg ?? null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,day" }
    );
  } catch {
    // Best effort only.
  }
}

// ---------- Gemini call (hedged Flash, temperature 0, JSON out) ----------

interface GeminiResult {
  ok: boolean;
  parsed: Record<string, unknown> | null;
  error: string;
  model: string;
}

async function callGeminiJson(
  selection: MealKeySelection,
  system: string,
  userText: string,
  photoBase64: string,
  mimeType: string,
  validate: (parsed: Record<string, unknown>) => boolean,
  deadline: number = Date.now() + OVERALL_DEADLINE_MS
): Promise<GeminiResult> {
  const raceModel = async (model: string) =>
    hedgedAttempts(
      orderedKeyIndexes(selection, model).map((ki) => ({
        keyIndex: ki,
        model,
        run: async (signal: AbortSignal) => {
          try {
            const remaining = deadline - Date.now();
            if (remaining < 1_000) {
              return {
                ok: false as const,
                timedOut: true,
                error: `${model} deadline reached`,
              };
            }
            // Key as query param per the Gemini API contract; never logged.
            const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(selection.keys[ki])}`;
            const res = await fetch(url, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              signal: AbortSignal.any([
                signal,
                AbortSignal.timeout(Math.min(ATTEMPT_TIMEOUT_MS, remaining)),
              ]),
              body: JSON.stringify({
                systemInstruction: { parts: [{ text: system }] },
                contents: [
                  {
                    role: "user",
                    parts: [
                      { inlineData: { mimeType, data: photoBase64 } },
                      { text: userText },
                    ],
                  },
                ],
                generationConfig: {
                  responseMimeType: "application/json",
                  temperature: 0,
                  maxOutputTokens: 1500,
                  // NativeMode diagnosis: default thinking is the hang.
                  // Meal identification/OCR keeps Flash, with minimal
                  // thinking and a semantic quality gate below.
                  thinkingConfig: { thinkingLevel: "minimal" },
                },
              }),
            });
            const bodyText = await res.text().catch(() => "");
            if (!res.ok) {
              return {
                ok: false as const,
                quota: res.status === 429,
                fatal: res.status === 403,
                capacity: res.status === 503,
                error: `${model} returned HTTP ${res.status}`,
              };
            }
            let data: {
              candidates?: { content?: { parts?: { text?: string }[] } }[];
            };
            try {
              data = JSON.parse(bodyText) as typeof data;
            } catch {
              return {
                ok: false as const,
                error: `${model} returned bad JSON`,
              };
            }
            const text = (data.candidates?.[0]?.content?.parts ?? [])
              .map((part) => part.text ?? "")
              .join("");
            const parsed = text.trim() ? parseJsonReply(text) : null;
            if (!parsed || !validate(parsed)) {
              return {
                ok: false as const,
                error: `${model} returned an incomplete reply`,
              };
            }
            return { ok: true as const, value: parsed };
          } catch (e) {
            if (signal.aborted) {
              return { ok: false as const, error: "aborted" };
            }
            const timedOut = e instanceof Error && e.name === "TimeoutError";
            return {
              ok: false as const,
              timedOut,
              error: timedOut
                ? `${model} timed out`
                : e instanceof Error
                  ? e.message
                  : String(e),
            };
          }
        },
      })),
      {
        staggerMs: HEDGE_STAGGER_MS,
        deadline,
        onFailure: (attempt, failure) => {
          if (failure.quota || failure.timedOut) {
            keyCooldowns.set(
              cooldownId(selection, attempt.keyIndex, model),
              Date.now() + KEY_COOLDOWN_MS
            );
          } else if (failure.fatal) {
            // A dead key is dead for both models.
            for (const m of [MEAL_LEAD_MODEL, MEAL_FALLBACK_MODEL]) {
              keyCooldowns.set(
                cooldownId(selection, attempt.keyIndex, m),
                Date.now() + KEY_DEAD_COOLDOWN_MS
              );
            }
          }
        },
      }
    );

  const lead = await raceModel(MEAL_LEAD_MODEL);
  if (lead.winner) {
    return {
      ok: true,
      parsed: lead.winner.value,
      error: "",
      model: MEAL_LEAD_MODEL,
    };
  }
  // Fallback only after the smartest model has actually failed (or is
  // in quota cooldown) — never hedged in parallel, so a normal meal
  // burns exactly one attempt on the borrowed key.
  if (Date.now() < deadline - 1_000) {
    const fallback = await raceModel(MEAL_FALLBACK_MODEL);
    if (fallback.winner) {
      return {
        ok: true,
        parsed: fallback.winner.value,
        error: "",
        model: MEAL_FALLBACK_MODEL,
      };
    }
    const fallbackError = fallback.failures.at(-1)?.failure.error;
    if (fallbackError) {
      return {
        ok: false,
        parsed: null,
        error: fallbackError,
        model: MEAL_FALLBACK_MODEL,
      };
    }
  }
  return {
    ok: false,
    parsed: null,
    error:
      lead.failures.at(-1)?.failure.error ??
      `${MEAL_LEAD_MODEL} is cooling down after a quota failure`,
    model: MEAL_LEAD_MODEL,
  };
}


const MEAL_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["isFood", "items", "uncertainty"],
  properties: {
    isFood: { type: "boolean" },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "foodKey",
          "gramsLow",
          "gramsEstimate",
          "gramsHigh",
          "confidence",
          "portionConfidence",
          "notes",
          "hiddenIngredients",
        ],
        properties: {
          foodKey: { type: "string" },
          gramsLow: { type: "number" },
          gramsEstimate: { type: "number" },
          gramsHigh: { type: "number" },
          confidence: { type: "number" },
          portionConfidence: { type: "number" },
          notes: { type: "string" },
          hiddenIngredients: {
            type: "array",
            items: { type: "string" },
          },
        },
      },
    },
    uncertainty: { type: "string" },
  },
};

const NUTRIENT_BLOCK_SCHEMA = {
  type: ["object", "null"],
  additionalProperties: false,
  required: ["kcal", "proteinG", "carbsG", "fatG", "fibreG", "sodiumMg"],
  properties: {
    kcal: { type: ["number", "null"] },
    proteinG: { type: ["number", "null"] },
    carbsG: { type: ["number", "null"] },
    fatG: { type: ["number", "null"] },
    fibreG: { type: ["number", "null"] },
    sodiumMg: { type: ["number", "null"] },
  },
};

const LABEL_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "readable",
    "productName",
    "servingGrams",
    "per100",
    "perServing",
    "confidence",
    "notes",
  ],
  properties: {
    readable: { type: "boolean" },
    productName: { type: ["string", "null"] },
    servingGrams: { type: ["number", "null"] },
    per100: NUTRIENT_BLOCK_SCHEMA,
    perServing: NUTRIENT_BLOCK_SCHEMA,
    confidence: { type: "number" },
    notes: { type: "string" },
  },
};

/**
 * Meal analysis ladder: Qwen4 on OpenRouter (meal key, strict
 * schema, temperature 0, fixed seed, one repair), Luna fallback
 * (fallback key), then the existing Gemini hedge inside the
 * same 45s overall deadline. The quality gate and deterministic
 * nutrition maths are unchanged for every provider. Meal photos
 * only ever go to the pinned OpenRouter allowlist or Gemini.
 */
async function callMealAi(
  selection: MealKeySelection,
  routing: AiRoutingConfig,
  mode: "meal" | "label",
  system: string,
  userText: string,
  photoBase64: string,
  mimeType: string,
  validate: (parsed: Record<string, unknown>) => boolean
): Promise<GeminiResult> {
  const deadline = Date.now() + OVERALL_DEADLINE_MS;
  const openRouter = await completeOpenRouterLadder({
    job: "meal",
    routing,
    system,
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: `data:${mimeType};base64,${photoBase64}` },
          },
          { type: "text", text: userText },
        ],
      },
    ],
    json: true,
    jsonSchema: {
      name: mode === "meal" ? "mewmax_meal" : "mewmax_label",
      schema: mode === "meal" ? MEAL_JSON_SCHEMA : LABEL_JSON_SCHEMA,
    },
    temperature: 0,
    seed: 42,
    maxTokens: 1500,
    timeoutMs: 18_000,
    deadline: deadline - 12_000,
    validate: (text) => {
      const parsed = parseJsonReply(text);
      return parsed && validate(parsed) ? parsed : null;
    },
  });
  if (openRouter) {
    return {
      ok: true,
      parsed: openRouter.value,
      error: "",
      model: openRouter.model,
    };
  }
  if (selection.keys.length === 0) {
    return {
      ok: false,
      parsed: null,
      error: "openrouter unavailable and no gemini keys configured",
      model: MEAL_LEAD_MODEL,
    };
  }
  return callGeminiJson(
    selection,
    system,
    userText,
    photoBase64,
    mimeType,
    validate,
    deadline
  );
}

function parseJsonReply(text: string): Record<string, unknown> | null {
  const t = text.trim();
  const fenced = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  try {
    const parsed = JSON.parse(fenced?.[1] ?? t) as unknown;
    return typeof parsed === "object" && parsed !== null
      ? (parsed as Record<string, unknown>)
      : null;
  } catch {
    return null;
  }
}

// ---------- Meal mode ----------

const FOOD_LIST = MEAL_FOODS.map((f) => `${f.key} (${f.name})`).join(", ");

const MEAL_SYSTEM = `You identify food in a meal photo for a nutrition tracker. You NEVER estimate calories or nutrients — a deterministic database does that from your identification and gram estimates.

Rules:
- Identify each distinct food ONLY as a foodKey from this exact list: ${FOOD_LIST}
- If a visible food has no exact key, use the closest generic key and say so in notes. Never invent a key.
- For each item give gramsLow, gramsEstimate, gramsHigh: your honest portion range for what is on the plate, edible portion only. The range must be wide enough to cover your real uncertainty (photo portion estimates are rough) — a too-narrow range is a wrong answer.
- confidence is 0..1 for the identification itself.
- portionConfidence is 0..1 for the gram estimate only (how sure you are of the portion size, separate from what the food is). A heaped/mixed/occluded portion is low; a single countable item is high.
- DECOMPOSE composite plates into components, never one blended guess: eggs avocado toast = egg_whole + bread + avocado (+ oil/butter if sheen visible); grilled chicken plate = chicken + each side; Indian thali = roti/rice + dal + sabzi (mixed_vegetables or curry_sauce) + curd + cooking_oil_ghee.
- Countable anchors, edible grams: 1 egg ~50g, 1 bread slice 30-40g, 1 roti 35-45g, 1 naan 80-100g, half avocado 68-100g depending variety, chicken breast piece 140-200g, 1 cup cooked rice/dal ~180-200g. State the count you saw in notes (e.g. "2 eggs, 2 slices").
- Sanity-check composition before answering: toast cannot carry chicken-level protein; if your items imply that, you have misread the plate. Portions must be plausible for one plate.
- hiddenIngredients: things likely present but not clearly visible. Cooking oil/ghee/butter in a cooked dish is CALORIES, not a footnote: add it as its own item (typically 5-15g) whenever the dish is fried, curried, tadka dal, sabzi, or visibly glossy. List only truly minor traces in hiddenIngredients.
- If the photo shows no food, return isFood false and an empty items array.
- uncertainty: one short sentence on what most limits accuracy here (hidden oil, portion depth, mixed dish...).

Return exactly: { "isFood": true|false, "items": [{ "foodKey": "...", "gramsLow": n, "gramsEstimate": n, "gramsHigh": n, "confidence": 0..1, "portionConfidence": 0..1, "notes": "...", "hiddenIngredients": ["..."] }], "uncertainty": "..." }`;

// ---------- Label mode ----------

const LABEL_SYSTEM = `You read a nutrition label photo (OCR) for a nutrition tracker. Transcribe ONLY numbers actually printed on the label — never estimate, never fill a gap from memory. A field you cannot read is null.

Rules:
- productName: as printed, or null.
- servingGrams: the printed serving size in grams (convert ml to grams 1:1 for drinks), or null.
- per100 and perServing: each { "kcal": n|null, "proteinG": n|null, "carbsG": n|null, "fatG": n|null, "fibreG": n|null, "sodiumMg": n|null } transcribed (fibre = dietary fibre / fiber as printed) from the matching printed column, or null if that column is not printed.
- Energy printed in kJ only: convert kcal = kJ / 4.184.
- Salt printed instead of sodium: sodiumMg = salt grams x 400 (sodium = salt / 2.5). If sodium is printed directly, use it as printed (convert g to mg).
- confidence is 0..1 for how legible the label was overall.
- If the photo is not a nutrition label, or nothing is legible, return readable false and nulls.

Return exactly: { "readable": true|false, "productName": "..."|null, "servingGrams": n|null, "per100": {...}|null, "perServing": {...}|null, "confidence": 0..1, "notes": "..." }`;

/** Validate one transcribed nutrient block; nulls stay null (unknown
 *  is never silently turned into zero). Out-of-range values null out. */
function validateNutrientBlock(
  raw: unknown,
  per: "100g" | "serving"
): Partial<Record<keyof Nutrients, number | null>> | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const max = per === "100g" ? { kcal: 950, macro: 100 } : { kcal: 3000, macro: 400 };
  const pick = (v: unknown, hi: number): number | null =>
    typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= hi
      ? Math.round(v * 10) / 10
      : null;
  const block = {
    kcal: pick(o.kcal, max.kcal),
    proteinG: pick(o.proteinG, max.macro),
    carbsG: pick(o.carbsG, max.macro),
    fatG: pick(o.fatG, max.macro),
    fibreG: pick(o.fibreG ?? o.fiberG, max.macro),
    sodiumMg: pick(o.sodiumMg, 40000),
  };
  const reconciled = reconcileNutrientBlock(block, per);
  return Object.values(reconciled).some((v) => v !== null) ? reconciled : null;
}

function isComplete(
  b: Partial<Record<keyof Nutrients, number | null>> | null
): b is Nutrients {
  // Core five complete; fibre may legitimately be unprinted on a
  // label, so it never blocks derivation — it stays null (unknown),
  // never silently zero.
  return (
    b !== null &&
    b.kcal != null &&
    b.proteinG != null &&
    b.carbsG != null &&
    b.fatG != null &&
    b.sodiumMg != null
  );
}

type NutrientBlock = Partial<Record<keyof Nutrients, number | null>>;

/** Scale a possibly-partial block, preserving nulls as unknown. */
function scaleBlock(block: NutrientBlock, factor: number): NutrientBlock {
  const out: NutrientBlock = {};
  for (const [k, v] of Object.entries(block) as [keyof Nutrients, number | null][]) {
    out[k] =
      v === null
        ? null
        : k === "kcal" || k === "sodiumMg"
          ? Math.round(v * factor)
          : Math.round(v * factor * 10) / 10;
  }
  return out;
}

function roundBlock(block: NutrientBlock): NutrientBlock {
  return scaleBlock(block, 1);
}

// ---------- Barcode mode (Open Food Facts, no AI, no quota) ----------

/** GTIN check digit (EAN-8/UPC-12/EAN-13/GTIN-14 share the algorithm). */
function validBarcode(code: string): boolean {
  if (!/^\d+$/.test(code) || ![8, 12, 13, 14].includes(code.length)) {
    return false;
  }
  const digits = code.split("").map(Number);
  const check = digits.pop() as number;
  let sum = 0;
  digits.reverse().forEach((d, i) => {
    sum += d * (i % 2 === 0 ? 3 : 1);
  });
  return (10 - (sum % 10)) % 10 === check;
}

async function barcodeLookup(code: string): Promise<NextResponse> {
  const fields =
    "product_name,brands,serving_quantity,nutriments,nutrition_data_per";
  const url = `https://world.openfoodfacts.org/api/v2/product/${code}.json?fields=${fields}`;
  let res: Response;
  try {
    res = await fetch(url, {
      headers: {
        // Open Food Facts asks API users to identify themselves.
        "User-Agent": "MewMaxMealTracker/1.0 (meal tracker; contact via app)",
        Accept: "application/json",
      },
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    return err(
      "barcode_lookup_failed",
      "Open Food Facts did not respond — try again, or photograph the label instead.",
      502
    );
  }
  if (res.status === 404) {
    return err(
      "barcode_not_found",
      "That barcode is not in Open Food Facts — photograph the nutrition label instead.",
      404
    );
  }
  if (!res.ok) {
    return err(
      "barcode_lookup_failed",
      `Open Food Facts returned HTTP ${res.status} — try again, or photograph the label instead.`,
      502
    );
  }
  const data = (await res.json().catch(() => null)) as {
    status?: number;
    product?: {
      product_name?: string;
      brands?: string;
      serving_quantity?: number | string;
      nutriments?: Record<string, unknown>;
    };
  } | null;
  const product = data?.product;
  if (!data || data.status !== 1 || !product) {
    return err(
      "barcode_not_found",
      "That barcode is not in Open Food Facts — photograph the nutrition label instead.",
      404
    );
  }
  const n = product.nutriments ?? {};
  const num = (v: unknown): number | null => {
    const x = typeof v === "string" ? parseFloat(v) : v;
    return typeof x === "number" && Number.isFinite(x) && x >= 0 ? x : null;
  };
  const kcal100 =
    num(n["energy-kcal_100g"]) ??
    (num(n["energy_100g"]) !== null
      ? (num(n["energy_100g"]) as number) / 4.184
      : null);
  const sodium100g = num(n["sodium_100g"]); // grams in OFF
  const salt100g = num(n["salt_100g"]);
  // OFF is crowd-sourced: bound every field to the physically
  // possible per-100g range (same caps as the label validator) —
  // an out-of-range entry reads as unknown, never as fact.
  const bounded = (v: number | null, hi: number): number | null =>
    v === null || v > hi ? null : v;
  const per100: Partial<Record<keyof Nutrients, number | null>> = {
    kcal: bounded(kcal100 === null ? null : Math.round(kcal100), 950),
    proteinG: bounded(num(n["proteins_100g"]), 100),
    carbsG: bounded(num(n["carbohydrates_100g"]), 100),
    fatG: bounded(num(n["fat_100g"]), 100),
    fibreG: bounded(num(n["fiber_100g"]), 100),
    sodiumMg: bounded(
      sodium100g !== null
        ? Math.round(sodium100g * 1000)
        : salt100g !== null
          ? Math.round(salt100g * 400)
          : null,
      40000
    ),
  };
  Object.assign(per100, reconcileNutrientBlock(per100, "100g"));
  const present = Object.entries(per100).filter(([, v]) => v !== null);
  if (present.length === 0) {
    return err(
      "barcode_no_nutrition",
      "That product is in Open Food Facts but has no nutrition data — photograph the label instead.",
      422
    );
  }
  const servingRaw = num(product.serving_quantity);
  const servingG =
    servingRaw !== null && servingRaw > 0 && servingRaw <= 2000
      ? servingRaw
      : null;
  const perServing =
    servingG !== null && servingG > 0 && isComplete(per100)
      ? scaleBlock(per100, servingG / 100)
      : null;
  return NextResponse.json({
    ok: true,
    mode: "barcode",
    source: "open_food_facts",
    barcode: code,
    productName: product.product_name?.trim() || null,
    brand: product.brands?.trim() || null,
    servingGrams: servingG,
    per100,
    perServing,
    missing: Object.entries(per100)
      .filter(([, v]) => v === null)
      .map(([k]) => k),
  });
}

// ---------- Request handling ----------

function validDay(day: unknown): string | null {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const d = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== day) {
    return null;
  }
  // The cap is keyed by the claimed day, so the day must be near today
  // (client timezone vs UTC) — otherwise varying the day dodges the cap.
  const diffDays = Math.abs(Date.now() - d.getTime()) / 86_400_000;
  return diffDays <= 2 ? day : null;
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const admin = serviceClient();
  if (!admin) {
    return err("meal_ai_not_configured", "Meal tracking is not configured yet.", 503);
  }
  const authHeader = req.headers.get("authorization") ?? "";
  const tok = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!tok) return err("unauthorized", "Sign in required.", 401);
  const ent = await entitlementForToken(admin, tok);
  if (!ent) return err("unauthorized", "Sign in required.", 401);
  if (!ent.is_premium && !ent.is_admin) {
    return NextResponse.json(
      {
        ok: false,
        error: "pro_only",
        code: "pro_only",
        detail: "Meal tracking is part of MewMax Pro.",
      },
      { status: 403 }
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return err("bad_request", "Body is not JSON.", 400);
  }

  // R2 transport: mealKey proves ownership by its prefix. An
  // invalid key is rejected WITHOUT deleting (it may not be the
  // caller's object); a valid key is deleted in the finally below
  // on every path — success, cap, cache hit, AI failure, bad
  // request — so a meal photo is never kept after analysis.
  const mealKey =
    typeof body.mealKey === "string" && body.mealKey.length > 0
      ? body.mealKey
      : typeof body.meal_key === "string" && body.meal_key.length > 0
        ? body.meal_key
        : null;
  const mealRequestId =
    typeof body.mealRequestId === "string" && body.mealRequestId.length > 0
      ? body.mealRequestId
      : typeof body.meal_request_id === "string" &&
          body.meal_request_id.length > 0
        ? body.meal_request_id
        : null;
  if (mealKey && !isValidMealKey(mealKey, ent.userId, mealRequestId)) {
    return err(
      "meal_key_invalid",
      "mealKey does not belong to this user and meal request.",
      400
    );
  }
  try {
    return await handleMealRequest(admin, ent, body, mealKey);
  } finally {
    if (mealKey) {
      await deleteR2Object(mealKey, { timeoutMs: 2_500 });
    }
  }
}

async function handleMealRequest(
  admin: Admin,
  ent: { userId: string; is_admin: boolean; is_premium: boolean },
  body: Record<string, unknown>,
  mealKey: string | null
): Promise<NextResponse> {
  // Barcode: explicit mode, or a barcode value alongside meal/label.
  const barcodeRaw =
    typeof body.barcode === "string" ? body.barcode.replace(/[\s-]/g, "") : "";
  if (body.mode === "barcode" || barcodeRaw.length > 0) {
    if (!validBarcode(barcodeRaw)) {
      return err(
        "bad_barcode",
        "Barcode must be 8, 12, 13 or 14 digits with a valid check digit.",
        400
      );
    }
    return barcodeLookup(barcodeRaw);
  }

  const mode = body.mode;
  if (mode !== "meal" && mode !== "label") {
    return err("bad_request", "mode must be 'meal', 'label' or 'barcode'.", 400);
  }
  const day = validDay(body.day);
  if (!day) {
    return err("bad_request", "day must be today's date as YYYY-MM-DD.", 400);
  }
  const keySelection = getMealKeySelection();
  const mealOpenRouterReady =
    !openRouterKillSwitch() &&
    Boolean(openRouterJobKey("meal") || openRouterJobKey("fallback"));
  if (keySelection.keys.length === 0 && !mealOpenRouterReady) {
    return err(
      "meal_ai_not_configured",
      "Meal AI is not configured yet (no meal AI keys). Barcode lookup still works.",
      503
    );
  }
  const routing = await aiRoutingForLane("meal");

  // Resolve the photo: R2 mealKey wins when both are sent (the
  // object is deleted by the caller's finally either way); base64
  // photoBase64 is the preserved fallback.
  const transport = mealKey ? "r2" : "base64";
  const bodyMimeType =
    typeof body.mimeType === "string" && MIME_TYPES.includes(body.mimeType)
      ? body.mimeType
      : null;
  let photoBase64: string;
  let mimeType: string;
  if (mealKey) {
    if (!cloudflareReadiness().r2) {
      return err(
        "r2_unavailable",
        "R2 meal upload not configured; use base64.",
        503
      );
    }
    const fetched = await fetchR2ObjectBase64(mealKey, {
      maxBytes: MAX_MEAL_PHOTO_BYTES,
      timeoutMs: 10_000,
    });
    if (!fetched.ok) {
      if (fetched.code === "payload_too_large") {
        return err(
          "meal_photo_too_large",
          "Meal photo too large; resize and retry.",
          413
        );
      }
      if (fetched.code === "r2_unavailable") {
        return err(
          "r2_unavailable",
          "R2 meal upload not configured; use base64.",
          503
        );
      }
      return err(
        "meal_photo_fetch_failed",
        "Could not fetch the meal photo from R2; re-upload or use base64.",
        502
      );
    }
    photoBase64 = fetched.base64;
    mimeType =
      fetched.contentType && MIME_TYPES.includes(fetched.contentType)
        ? fetched.contentType
        : (bodyMimeType ?? "image/jpeg");
  } else {
    photoBase64 =
      typeof body.photoBase64 === "string" ? body.photoBase64 : "";
    if (!photoBase64 || !/^[A-Za-z0-9+/=]+$/.test(photoBase64)) {
      return err(
        "bad_request",
        "mealKey (R2) or photoBase64 (base64 image) is required.",
        400
      );
    }
    if (photoBase64.length > MAX_PHOTO_CHARS) {
      return err("meal_photo_too_large", "Photo too large.", 413);
    }
    if (!bodyMimeType) {
      return err("bad_request", "mimeType must be image/jpeg, image/png or image/webp.", 400);
    }
    mimeType = bodyMimeType;
  }

  // Identical photo from the same user: serve the cached result free —
  // no cap slot, no AI quota. The routing signature is part of
  // the key so a provider or model switch never replays another
  // provider's answer as its own.
  const routingSignature =
    routing.enabled && routing.meal === "openrouter"
      ? `openrouter:${modelChoiceForJob("meal", routing)}:${routing.requireZdr ? "zdr" : "nozdr"}:v1`
      : "gemini:v1";
  const hash = createHash("sha256")
    .update(`${ent.userId}:${mode}:${routingSignature}:`)
    .update(photoBase64)
    .digest("hex");
  const cached = cacheGet(hash);
  if (cached) {
    // The cached payload's photo count is from when it was first
    // analysed — serving it today would misstate today's usage.
    return NextResponse.json({
      ...cached,
      day,
      transport,
      cached: true,
      photoCountToday: null,
      dailyPhotoCap: DAILY_PHOTO_CAP,
    });
  }

  const photoCount = await reservePhotoSlot(admin, ent.userId, day);
  if (photoCount === null) {
    return err(
      "meal_daily_cap",
      `You've used today's ${DAILY_PHOTO_CAP} meal photo analyses — it resets tomorrow. Barcode lookup still works.`,
      429
    );
  }

  const result = await callMealAi(
    keySelection,
    routing,
    mode,
    mode === "meal" ? MEAL_SYSTEM : LABEL_SYSTEM,
    mode === "meal"
      ? "Identify the food in this meal photo and estimate portions."
      : "Transcribe the nutrition label in this photo.",
    photoBase64,
    mimeType,
    (candidate) => {
      // Quality gate: only a semantically complete Flash reply can
      // win the race. Honest no-food / unreadable-label replies are
      // complete answers and still surface as their named 422s.
      if (mode === "meal") {
        if (candidate.isFood === false) return Array.isArray(candidate.items);
        return (
          candidate.isFood === true &&
          validateMealItems(candidate.items).items.length > 0
        );
      }
      if (candidate.readable === false) return true;
      return (
        candidate.readable === true &&
        (validateNutrientBlock(candidate.per100, "100g") !== null ||
          validateNutrientBlock(candidate.perServing, "serving") !== null)
      );
    }
  );
  if (!result.ok) {
    await releasePhotoSlot(admin, ent.userId, day, photoCount);
    return err(
      "meal_ai_unavailable",
      `Meal AI could not analyse the photo (${result.error}). Try again in a minute.`,
      503
    );
  }
  const parsed = result.parsed;
  if (!parsed) {
    await releasePhotoSlot(admin, ent.userId, day, photoCount);
    return err(
      "meal_ai_unavailable",
      "Meal AI returned an unreadable reply. Try again.",
      503
    );
  }

  if (mode === "meal") {
    const { items, dropped } = validateMealItems(parsed.items);
    if (parsed.isFood === false || items.length === 0) {
      return err(
        "meal_unrecognized",
        "No recognisable food in that photo — try a clearer shot of the plate.",
        422
      );
    }
    const meal = computeMeal(items);
    const payload: Record<string, unknown> = {
      ok: true,
      mode,
      day,
      transport,
      model: result.model,
      items: meal.items,
      totals: meal.totals,
      uncertainty:
        typeof parsed.uncertainty === "string"
          ? parsed.uncertainty.slice(0, 300)
          : "",
      droppedItems: dropped,
      photoCountToday: photoCount,
      dailyPhotoCap: DAILY_PHOTO_CAP,
      cached: false,
    };
    cacheSet(hash, payload);
    return NextResponse.json(payload);
  }

  // Label mode.
  const servingRaw = parsed.servingGrams;
  const servingGrams =
    typeof servingRaw === "number" &&
    Number.isFinite(servingRaw) &&
    servingRaw > 0 &&
    servingRaw <= 2000
      ? Math.round(servingRaw * 10) / 10
      : null;
  let per100 = validateNutrientBlock(parsed.per100, "100g");
  let perServing = validateNutrientBlock(parsed.perServing, "serving");
  // Derive the missing side deterministically when the printed side is
  // complete and the serving size is known — arithmetic, not AI.
  if (!per100 && isComplete(perServing) && servingGrams) {
    per100 = scaleBlock(perServing, 100 / servingGrams);
  }
  if (!perServing && isComplete(per100) && servingGrams) {
    perServing = scaleBlock(per100, servingGrams / 100);
  }
  if (parsed.readable === false || (!per100 && !perServing)) {
    return err(
      "label_unreadable",
      "That label could not be read — try a sharper, straight-on photo of the nutrition table.",
      422
    );
  }
  const confRaw = parsed.confidence;
  const payload: Record<string, unknown> = {
    ok: true,
    mode,
    day,
    transport,
    model: result.model,
    productName:
      typeof parsed.productName === "string"
        ? parsed.productName.slice(0, 120)
        : null,
    servingGrams,
    per100: per100 ? roundBlock(per100) : per100,
    perServing: perServing ? roundBlock(perServing) : perServing,
    confidence:
      typeof confRaw === "number" && Number.isFinite(confRaw)
        ? Math.min(1, Math.max(0, Math.round(confRaw * 100) / 100))
        : null,
    notes: typeof parsed.notes === "string" ? parsed.notes.slice(0, 300) : "",
    photoCountToday: photoCount,
    dailyPhotoCap: DAILY_PHOTO_CAP,
    cached: false,
  };
  cacheSet(hash, payload);
  return NextResponse.json(payload);
}

export async function GET(): Promise<NextResponse> {
  return err("method_not_allowed", "POST only.", 405);
}
