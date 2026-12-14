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
