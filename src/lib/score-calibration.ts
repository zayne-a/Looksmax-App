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
 * Complete/full AI scan calibration (2026-12-25). The AI returns
 * its own overall PSL on the /8 scale; this transparent linear
 * mapping translates each model's raw overall idiom onto the
 * product scale. Fitted on stored anchor faces (see
 * docs/scoring-engines.md), applied identically to every face,
 * never per-face forcing. No floor: a face earning under 1 keeps
 * it; the only bounds are the 0-8 scale itself.
 */
export const FULL_AI_CALIBRATION: Record<
  string,
  { slope: number; intercept: number }
> = {
  // Anchor probe 2026-12-25 (front only, temp 0): Flash Preview
  // raw ba-before 4.8, Liam 5.8, dating 6.5, morph 7.0, chad 7.0.
  // Mapping spreads the compressed raw idiom onto the harsh
  // product scale: 4.8->2.4, 5.8->4.8, 6.5->6.4, 7.0->7.6.
  "gemini-3-flash-preview": { slope: 2.36, intercept: -8.93 },
  // Lite raw same anchors: ba 4.5, Liam 6.2, chad/morph 7.0,
  // dating 7.2 (ordering weaker; Lite is fallback only).
  // Mapping: 4.5->2.45, 6.2->5.68, 7.0->7.2, 7.2->7.58.
  "gemini-3.5-flash-lite": { slope: 1.9, intercept: -6.1 },
};

export function calibrateFullAiPsl(
  rawOverall: number | null,
  model: string
): number | null {
  if (rawOverall === null || !Number.isFinite(rawOverall)) return null;
  const c = FULL_AI_CALIBRATION[model] ?? { slope: 1, intercept: 0 };
  const mapped = c.slope * rawOverall + c.intercept;
  return Math.round(Math.min(8, Math.max(0, mapped)) * 100) / 100;
}
