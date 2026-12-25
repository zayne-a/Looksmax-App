/**
 * Strict PSL translation for gemini-3.5-flash-lite criteria.
 *
 * Live anchor probes on 2026-12-14 showed Lite reads soft tissue
 * roughly 15-25 points hotter than the Flash idiom the frozen
 * capped-slice calibration was fitted to: the fat anchor landed
 * 3.59-4.15 instead of near 2, ordinary faces saturated the AI
 * slice cap and landed elite. This linear translation maps Lite's
 * generous idiom back onto the strict population scale before
 * assembly. It is a model calibration, not a per-face adjustment:
 * every criterion and region from Lite passes through the same
 * function, ordering is preserved, and weak reads stay weak.
 *
 * Anchors after translation: fat soft ~50, ordinary soft ~66,
 * chad soft ~70. Photo quality is a confidence signal and is
 * never translated.
 */
export const LITE_CALIBRATION_SLOPE = 0.8;
export const LITE_CALIBRATION_INTERCEPT = 2.6;

export function calibrateLiteScore(score: number | null): number | null {
  if (score === null || !Number.isFinite(score)) return null;
  const translated =
    LITE_CALIBRATION_SLOPE * score + LITE_CALIBRATION_INTERCEPT;
  return Math.round(Math.min(100, Math.max(0, translated)) * 10) / 10;
}

type ScoredEntry = { score: number | null; reason: string };

export function calibrateLiteEntries<T extends Record<string, ScoredEntry>>(
  entries: T,
  skip: readonly string[] = []
): T {
  const out: Record<string, ScoredEntry> = { ...entries };
  for (const key of Object.keys(out)) {
    if (skip.includes(key)) continue;
    const entry = out[key];
    out[key] = { ...entry, score: calibrateLiteScore(entry.score) };
  }
  return out as T;
}

/**
 * Complete/full AI scan calibration v9 (2026-12-25, harsh).
 * Prompt v9 teaches percentile ranking, but Gemini raw overall
 * still compresses into a generous middle and varies run to run
 * (anchor probes: ba-before raw 4.2-4.8, Liam 6.2, dating 6.8,
 * morph 6.4). This piecewise-linear map translates raw idiom
 * onto the harsh product scale: average raw ~5.0 lands ~3.7,
 * clearly attractive raw 5.4 lands 4.3, elite raw 6.6 lands 5.7,
 * only raw 8.0 reaches 7.5. Applied identically to every face,
 * ordering preserved, no floor: weak raw stays weak, bounds are
 * only the 0-8 scale itself. Lite fallback maps slightly harsher
 * because its raw idiom ran hotter on the same anchors.
 */
export const FULL_AI_CALIBRATION: Record<
  string,
  { points: ReadonlyArray<readonly [number, number]> }
> = {
  "gemini-3-flash-preview": {
    points: [
      [0, 0], [2, 0.9], [3, 1.8], [4, 2.7], [4.8, 3.4],
      [5.5, 4.4], [6.2, 5.2], [6.8, 6.0], [7.2, 6.5],
      [7.6, 7.0], [8, 7.5],
    ],
  },
  "gemini-3.5-flash-lite": {
    points: [
      [0, 0], [2, 0.8], [3, 1.6], [4, 2.5], [4.8, 3.2],
      [5.5, 4.1], [6.2, 4.9], [6.8, 5.7], [7.2, 6.2],
      [7.6, 6.7], [8, 7.3],
    ],
  },
};

export function calibrateFullAiPsl(
  rawOverall: number | null,
  model: string
): number | null {
  if (rawOverall === null || !Number.isFinite(rawOverall)) return null;
  const pts = FULL_AI_CALIBRATION[model]?.points;
  if (!pts) return Math.round(Math.min(8, Math.max(0, rawOverall)) * 100) / 100;
  const x = Math.min(8, Math.max(0, rawOverall));
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i];
    if (x <= x1) {
      const [x0, y0] = pts[i - 1];
      const y = y0 + ((y1 - y0) * (x - x0)) / (x1 - x0);
      return Math.round(Math.min(8, Math.max(0, y)) * 100) / 100;
    }
  }
  return pts[pts.length - 1][1];
}

/**
 * Deterministic trait caps (prompt v9 rules, enforced server
 * side because the model does not always obey its own caps).
 * A weak core trait caps the final score no matter how generous
 * the raw overall was. Null criteria never cap.
 */
export function applyFullAiTraitCaps(
  finalPsl: number | null,
  criteria: Record<string, { score: number | null } | undefined>
): number | null {
  if (finalPsl === null) return null;
  const s = (k: string) => criteria[k]?.score ?? null;
  let cap = 8;
  const lean = s("facialLeanness");
  const bone = s("boneStructure");
  const harmony = s("harmony");
  const skin = s("skinQuality");
  const eye = s("eyeArea");
  const hair = s("hairFraming");
  if (lean !== null && lean <= 35) cap = Math.min(cap, 3.2);
  if (bone !== null && bone <= 35) cap = Math.min(cap, 3.4);
  if (harmony !== null && harmony <= 35) cap = Math.min(cap, 3.6);
  if (skin !== null && skin <= 35) cap = Math.min(cap, 4.8);
  if (eye !== null && eye <= 35) cap = Math.min(cap, 4.6);
  if (hair !== null && hair <= 35) cap = Math.min(cap, 5.2);
  const core = [bone, harmony, lean, skin, eye].filter(
    (v): v is number => v !== null
  );
  if (core.filter((v) => v <= 45).length >= 2) cap = Math.min(cap, 4.2);
  // Elite gates: 6+ needs bone/harmony/leanness all strong.
  const trio = [bone, harmony, lean].filter(
    (v): v is number => v !== null
  );
  if (trio.length === 3) {
    const weakest = Math.min(...trio);
    if (weakest < 60) cap = Math.min(cap, 5.0);
    else if (weakest < 65) cap = Math.min(cap, 5.5);
    else if (weakest < 72) cap = Math.min(cap, 6.0);
    else if (weakest < 78) cap = Math.min(cap, 6.5);
  }
  return Math.round(Math.min(finalPsl, cap) * 100) / 100;
}
