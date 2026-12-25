const round2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));

/**
 * Potential bias (Zayne, 2026-12-25): Potential should read
 * naturally higher, usually around 6 to 7, based on fixable
 * levers. This is a soft bias, not a floor: low scores can stay
 * below 6, mid scores land in the 6s, strong scores approach
 * 7 to 7.5. PSL itself is never changed here.
 */
export function biasedPotential(
  rawPotential: number,
  score: number | null
): number {
  if (score === null || !Number.isFinite(score)) {
    return round2(clamp(Number.isFinite(rawPotential) ? rawPotential : 6, 0.5, 7.5));
  }
  if (score >= 7.5) return round2(score);

  const raw = Number.isFinite(rawPotential) ? rawPotential : score;
  const headroom = clamp(raw - score, 0, 1.5);
  const softTarget = 4.15 + 0.43 * score + 0.22 * headroom;
  const biased = Math.max(raw + 0.15, softTarget, score + 0.1);
  return round2(clamp(biased, 0.5, 7.5));
}
