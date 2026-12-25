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
Anchor probe 2026-12-25 (front only, temp 0, Flash Preview raw):
ba-before 4.8, Liam 5.8, dating 6.5, morph 7.0, chad 7.0.
Transparent per-model linear calibration in
src/lib/score-calibration.ts maps raw to product scale
(4.8->2.4, 5.8->4.8, 6.5->6.4, 7.0->7.6). No floor; Potential
banded 5-7.5 above score, elite edge excepted. Lite fallback
has its own mapping; its anchor ordering was weaker.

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
