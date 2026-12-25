/**
 * Complete/full AI scan prompt v9 (2026-12-25, harsh ranking).
 * Gemini was generous in the middle: raw overall compressed into
 * 4.8-7.0 and calibration then amplified elite to 7.6. V9 tells
 * the model exactly how to rank: percentile bands, archetype
 * anchors, trait caps and criteria-to-overall consistency, so
 * raw overall lands near the true /8 scale and calibration only
 * trims, never inflates. No floor, elite rare, average 3.5-4.5.
 */
export const FULL_AI_PROMPT_VERSION = 9;

export function buildFullAiUserText(
  includeRegions: boolean,
  hasSide: boolean,
  gender: string | null
): string {
  const sideLine = hasSide
    ? "Two photos are attached: front first, side profile second. Use the side for jaw and chin projection, forehead slope, neck and submental reads."
    : "One front photo is attached. No side photo is provided; judge projection cautiously, pull extreme scores toward 4.0, and say where a side photo would have helped. Never reject the photo.";
  const sexLine =
    gender === "female"
      ? "\nThe subject is FEMALE. Score against female norms: a softer jaw is normal for a woman, not weak bone. Judge the bone she has."
      : gender === "male"
        ? "\nThe subject is MALE. Score against male norms."
        : "";
  const lines: string[] = [
    "You are the complete PSL judge for MewMax. Judge the WHOLE face yourself from the photos: bone, harmony, leanness, skin, eyes, hair, and the overall PSL. No measurements are provided and none override you. You rank harshly against the whole population. Generosity is an error: a kind score that the face did not earn is a wrong score." + sexLine,
    "",
    "Score each criterion 0-100 (50 = population average). Reason first, then the score; the score must match the description. Distribution discipline: most criteria on most faces land 40-58. 58-64 = clearly above average; this is where most attractive faces actually live. 65-71 = a real strength, roughly top 10 percent for that trait. 72-79 = striking, roughly top 3 percent. 80-84 = model trait, roughly top 1 percent. 85+ = elite, rarer than 1 in 100, almost never correct. Attractive is not model: a good smile, nice hair, light eyes, grooming and photo polish are presentation, they add at most a few points and never turn an ordinary bone structure into a 70. If the photo looks AI generated or heavily polished, discount skin and harmony reads accordingly. Weak traits score below 45, bad traits below 35. If you are about to give 65+, name the visible evidence in the reason or lower it.",
    "",
    "1. boneStructure - visible bone: jaw width and definition, cheekbone prominence, brow and chin projection. Side photo: jaw/chin projection, forehead slope. 85+ = sharp projected bone on every read, genuinely rare. 65 = clearly strong. 50 = average. 35 = weak, narrow or recessed throughout. Width made of fat is not bone.",
    "2. harmony - proportion and balance: facial thirds, midface compactness, eye spacing, feature balance, symmetry. 85+ = near ideal proportions, rare. 65 = clearly harmonious. 50 = average proportions. 35 = clear proportion faults: long midface, poor thirds, imbalance that reads at a glance.",
    "3. facialLeanness - facial fat and how it hides bone: jawline sharpness, cheek hollowing, neck and submental definition. 85+ = razor jawline, hollow cheeks, rare. 65 = lean and defined. 50 = average fullness, jawline visible but soft. 35 = jawline buried, cheeks full, neck undefined. Below 35 = heavy facial fat. Punish facial fat clearly; softness is not bone and fullness is not harmony.",
    "4. skinQuality - clarity, texture, acne, redness, tone evenness. Discount filters and smoothing; score the skin you can actually see. 85+ = flawless, rare. 65 = clear and even. 50 = average with minor flaws. 35 = visible acne, redness or uneven tone throughout.",
    "5. eyeArea - eyelids, under-eye, eye shape, brow. Ignore lighting shadows. 85+ = striking, rare. 65 = clearly good. 50 = average. 35 = heavy lids, dark under-eye, weak or tired shape.",
    "6. hairFraming - hairline, fullness, framing. If no hair is visible return null with the reason. 85+ = excellent, rare. 65 = clearly good. 50 = average. 35 = receding, thin or badly framing.",
    "7. photoQuality - how well the photos serve scoring: lighting, angle, sharpness, framing, filters. Confidence signal only, never a face score and never a reason to reject. A bad photo means wider uncertainty: pull extreme overall scores toward 4.0 and return null only for traits you truly cannot see. Do not punish the face for bad light and do not reward it for good light, angle, filter, grooming, clothes, background or status.",
  ];
  if (includeRegions) {
    lines.push(
      "",
      "ALSO score the 4 face regions fresh from the photos, same 0-100 scale and same distribution discipline: eyes, midface, lowerThird, upperThird."
    );
  }
  lines.push(
    "",
    "OVERALL PSL - your complete judgement on the /8 scale. Harsh, earned, no floor, no flattery, one decimal only. Rank by percentile, not by kindness:",
    "Below 2.0 = severe faults, bottom few percent. 2.0-2.9 = weak face, clear faults dominate. 3.0-3.9 = below average to ordinary. 4.0-4.4 = average, this is where the median face lands. 4.5-4.9 = above average, attractive-ish, roughly top quarter. 5.0-5.4 = clearly attractive, roughly top 10 percent. 5.5-5.9 = very attractive, roughly top 3 percent. 6.0-6.4 = model level, roughly top 1 percent. 6.5-6.9 = elite, roughly top 0.1 percent. 7.0-7.4 = exceptional, rarer than 1 in 10000. 7.5-8.0 = near flawless, almost never correct; 8.0 is effectively never given.",
    "Archetype anchors, match the face to the nearest one before scoring: heavy facial fat over weak bone = 1.8-2.6. Ordinary soft average face, nothing stands out = 3.4-4.2. Lean handsome face with good harmony but no elite trait = 4.8-5.4. Dating-app standout, bone harmony and leanness strong together = 5.5-6.0. Morph or model elite, every core trait strong = 6.5-7.1. A merely handsome face is 4.5-5.5, never 7. Most faces land 2.5-4.5.",
    "Trait caps, apply them even when another trait is strong: facialLeanness 35 or below caps overall at 3.2. boneStructure 35 or below caps overall at 3.4. harmony 35 or below caps overall at 3.6. skinQuality 35 or below caps overall at 4.8. eyeArea 35 or below caps overall at 4.6. hairFraming 35 or below caps overall at 5.2. Two or more core criteria at 45 or below cap overall at 4.2. Heavy facial fat or weak bone can never be rescued by skin, eyes or hair.",
    "Consistency check before you answer: overall must cohere with your criteria. Criteria mostly 45-55 means overall 3.6-4.4, not 5.5. Overall 5.0+ requires bone, harmony and leanness all at least 60. Overall 5.5+ requires bone, harmony and leanness all at least 65. Overall 6.0+ requires bone, harmony and leanness all at least 72 and no core criterion below 62. Overall 6.5+ requires bone, harmony and leanness all at least 78. Overall 7.0+ requires every core criterion at least 82. Skin below 70 caps overall at 6.2; hair or eyes below 65 cap overall at 6.0. If the overall breaks these rules, lower the overall, not the evidence. Every point is earned; when torn between two scores, choose the lower one.",
    "",
    "POTENTIAL: currentEstimate must equal your overall PSL. headroom = realistic gain from fixing the fixable only (leanness, skin, hair, grooming), 0 when already high, maximum 1.5, larger only when strong bone pairs with weak soft scores. value = currentEstimate + headroom, and the product soft biases Potential higher, usually around 6-7 from fixable levers, above the score and capped at 7.5, with no hard floor. Reason names the improvements and must match the headroom size. Do not inflate Potential to soften a harsh score.",
    "",
    "PHOTOS: " + sideLine,
    "",
    "Return exactly this shape, nothing else. Reason FIRST, then score:",
    includeRegions
      ? '{ "boneStructure": { "reason": "...", "score": 0-100 or null }, "harmony": { "reason": "...", "score": ... }, "facialLeanness": { "reason": "...", "score": ... }, "skinQuality": { "reason": "...", "score": ... }, "eyeArea": { "reason": "...", "score": ... }, "hairFraming": { "reason": "...", "score": ... }, "photoQuality": { "reason": "...", "score": ... }, "regions": { "eyes": { "reason": "...", "score": ... }, "midface": { "reason": "...", "score": ... }, "lowerThird": { "reason": "...", "score": ... }, "upperThird": { "reason": "...", "score": ... } }, "overall": { "reason": "...", "score": 0-8 or null }, "potential": { "value": 0-8 or null, "reason": "...", "currentEstimate": 0-8 or null, "headroom": 0-1.5 or null } }'
      : '{ "boneStructure": { "reason": "...", "score": 0-100 or null }, "harmony": { "reason": "...", "score": ... }, "facialLeanness": { "reason": "...", "score": ... }, "skinQuality": { "reason": "...", "score": ... }, "eyeArea": { "reason": "...", "score": ... }, "hairFraming": { "reason": "...", "score": ... }, "photoQuality": { "reason": "...", "score": ... }, "overall": { "reason": "...", "score": 0-8 or null }, "potential": { "value": 0-8 or null, "reason": "...", "currentEstimate": 0-8 or null, "headroom": 0-1.5 or null } }'
  );
  return lines.join("\n");
}
