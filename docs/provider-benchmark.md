# MewMax vision provider benchmark

Status: protocol only. No OpenAI key, no live OpenAI call, no proof that
Terra or Luna beats Gemini Flash. Production remains free Gemini Flash
with NativeMode-style hedged attempts.

## Hypothesis

With the same MewMax system understanding, prompt, geometry signal,
quality gate and deterministic capped-slice assembly, GPT Terra may
read soft tissue more accurately and consistently than Gemini Flash.
Luna may be fast and cheap enough for meals, and is benchmark-only for
face until it proves itself. This is a hypothesis, not a result.

## Non-negotiable controls

- Identical front/side or meal/label image bytes for every provider.
- Identical system prompt, user prompt, geometry payload, food list,
  temperature 0 for face/meal, output schema and quality gate.
- Provider returns soft-slice criteria or food identification only.
  It never returns final PSL, calories or macros.
- Same deterministic capped-slice assembly and nutrition maths.
- Prompt version, model, latency, usage, failure kind and raw JSON are
  recorded for every attempt. Keys and photo bytes are never logged.
- Calibration, validation and locked-test subjects are disjoint.
  Calibration constants are fitted only on calibration rows and frozen
  before validation. Locked test is opened once for the decision.
- Face OpenAI use needs written policy clearance before production.
  Benchmarking does not override that gate.
- No provider is declared better from anchors, demos or one run.

## Face benchmark

### Dataset

- Calibration: existing stored anchors plus consented/rated faces,
  including fat/low, ordinary, strong and elite bands, both sexes.
- Validation: separate rated faces for prompt/gate checks.
- Locked test: human-rated held-out faces, front + side + repeat front.
- Minimum decision set: 100 locked-test subjects if available; below
  that, report confidence limits and do not switch production on noise.
- Each subject: 3 same-photo repeats per provider for model variance,
  plus repeat captures for photo variance. Keep the two separate.

### Calibration

1. Run Gemini Flash, Luna and Terra on calibration rows.
2. Compare each provider under the current frozen Gemini calibration.
3. Fit provider-specific linear translation on calibration rows only.
4. Freeze intercept/slope, capped-slice cap, sanity bound and prompt.
5. Evaluate once on locked test.

### Metrics and gates

- Primary: locked-test MAE against human PSL.
- Ranking: Spearman and pairwise ordering.
- Repeatability: same-photo range/SD and repeat-capture range/SD.
- Catastrophes: elite truth scored below 5, weak truth scored above
  5.5, absolute error above 1.5 PSL.
- Band behaviour: fat anchor near 2, chad anchor 7.5-7.9, morph/elite
  not compressed, ordinary centre not inflated.
- Reliability: failure rate, quality-gate rejection rate, p50/p90
  latency, attempts per success, cost per successful scan.
- Switch gate: Terra must beat Gemini on locked-test MAE and
  repeatability, with no worse catastrophe count, before production
  routing is even proposed. Luna face routing needs the same gate.

## Meal benchmark

### Dataset

- At least 100 real weighed meals before any accuracy claim.
- Each meal: photo before eating, every ingredient weighed, cooking
  oil/sauce/sugar recorded, packaged labels photographed where used.
- Split by meal/cook, not by photo, into calibration, validation and
  locked test. Repeated meals stay in one split.
- Include mixed dishes, Indian meals, restaurant portions, drinks,
  labels and no-food negatives.

### Metrics and gates

- Item identification precision/recall/F1 against weighed ingredients.
- Gram MAPE per item and whole meal.
- kcal and protein MAPE after deterministic nutrition maths.
- Range coverage: weighed truth inside predicted low-high range.
- Label OCR field accuracy; missing fields must stay missing.
- Failure rate, p50/p90 latency, attempts, cost per successful meal.
- Luna-first routing is allowed only if locked-test kcal/protein MAPE
  and range coverage are no worse than Gemini Flash within the
  pre-registered margin. Otherwise Terra or Gemini stays primary.

## Prompt packet

The benchmark prompt packet is versioned as
`mewmax-vision-benchmark-v1` and contains:

- Face: production soft-slice criteria, sex-aware norms, geometry as
  one signal, side-photo reads, reason-before-score, strict JSON,
  completeness quality gate, capped-slice explanation for the model
  that it does not decide final PSL.
- Meal: exact food-key list, honest gram ranges, hidden ingredients,
  uncertainty, no calorie estimation.
- Label: transcribe only printed values, null for unreadable fields,
  unit conversions, no memory filling.

Any prompt change increments the version and restarts calibration.
