# Switchable scoring engines (2026-12-25)

Goal: change scoring engine anytime, config only, no rewrite,
no app update. Every engine runs through the same executor
contract (src/lib/scoring-executors.ts): same input, same result
shape, same logging, idempotency and rollback.

## Production default: complete/full AI
Zayne ordered complete AI scan in this build. Default config
(version 2) resolves every scan to ai-gemini-full; when
SCORE_GEMINI_API_KEY (paid primary) is configured and wins the
attempt, provenance records ai-paid-provider. The AI judges the
whole face from front + side: bone, harmony, leanness, skin,
eyes, hair, regions (Pro), overall PSL /8 and Potential. No
geometry numbers are sent, no capped slice, no double counting.
Native uses the stored final directly and never re-derives the
hybrid for full-AI or automated scans. Cache version 9 forces
one re-score of hybrid-cached photos.

Models: Flash Preview primary, Flash Lite fallback, max 2
attempts, structured output, request id and provenance logged.

Harsh ranking v9 (2026-12-25, Zayne: Gemini is generous):
prompt in src/lib/full-ai-prompt.ts teaches percentile bands
(4.0-4.4 median, 5.0-5.4 top 10%, 6.0-6.4 top 1%, 7.0+
rarer than 1 in 10000), archetype anchors, trait caps and
criteria-to-overall consistency (6.0+ needs bone/harmony/
leanness 72+). Photo quality never rejects; bad photo pulls
extremes toward 4.0. Piecewise calibration in
src/lib/score-calibration.ts trims the generous middle instead
of amplifying it: raw 5.0->3.7, 5.4->4.3, 6.6->5.7, 8.0->7.5.
Deterministic trait caps enforce the prompt rules server side
(heavy fat caps 3.2, weak bone 3.4, elite gates by weakest of
bone/harmony/leanness). No floor; Potential soft biased usually 6-7, capped 7.5, above
score, elite edge excepted. Previous v8 calibration gave Liam
4.8, dating 6.4, morph/chad 7.6; v9 anchor probe results are
recorded in the calibration file header.

## Executors
- hybrid-v6: provider soft criteria + geometry capped-slice
  assembly in the route. Instant rollback target.
- ai-gemini-full: full AI, free pool.
- ai-paid-provider: full AI, paid primary key leads, free pool
  fallback only. Activation needs Zayne's paid key + spend cap.
- automated-v1: geometry-only executor, zero provider spend.
  Uses native geometryPsl, else bucket composite. Unmeasured
  traits stay null, never invented. Guardrail: max 5% rollout
  and never silent default until automatedApproved:true after
  held-out evaluation. Native geometry modules (segmentation,
  skin/hair measurement) are not server executors yet; that is
  the exact blocker for a richer automated engine.

## Switching
Config order: SCORE_ENGINE_FORCE env > app_settings
"scoring_engine" > SCORE_ENGINE_CONFIG env > defaults.
Examples: {"defaultEngine":"hybrid-v6"} rolls back instantly;
{"defaultEngine":"ai-paid-provider"} once the paid key exists;
{"rolloutEngine":"automated-v1","rolloutPercent":5} tests
automated on a slice. Provenance on every scan: requested,
executed, version, bucket, guardrail, key tier, model, attempts.

Proof: scripts/scoring-executors.test.mjs switches config for
each engine and assembles full-AI and automated through the
same contract; scripts/scoring-engine.test.mjs covers rollout,
guardrail and rollback force.
