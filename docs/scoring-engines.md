# Switchable scoring engines (2026-12-25)

Goal: change scoring engine anytime, no app update.

## Implemented now
- Router in src/lib/scoring-engine.ts, decided server side per
  scan: engine id/version, percentage rollout with stable user
  bucket, platform/app-version/cohort targeting, shadow engine
  decision, guardrails, instant rollback.
- Config: app_settings key "scoring_engine" (admin editable)
  over SCORE_ENGINE_CONFIG env JSON over defaults.
  SCORE_ENGINE_FORCE env overrides everything: instant rollback.
- Provenance stored with every scan result and logged:
  engineRequested, engineExecuted, engineVersion, shadowEngine,
  rolloutBucket, inRollout, guardrailApplied, configVersion,
  keyTier (paid-primary vs free-pool), model, attempts.
- Guardrail: automated-v1 unproved is capped at 5% rollout and
  can never be the silent default; exceeding needs
  automatedApproved:true after held-out evaluation.
- Production behaviour unchanged: default config resolves all
  scans to hybrid-v6, same prompt and calibration. Only
  hybrid-v6 executes in this pass; a routed non-hybrid engine is
  recorded honestly in provenance while hybrid runs. Never faked.

## Designed, not yet executed
- Engine executors: automated-v1 (on-device/server geometry
  module), ai-gemini-full (AI final score prompt), ai-paid-
  provider (paid key or other provider adapter). Each needs its
  own calibration validation before rollout above guardrail cap.
- Shadow execution: run shadow engine on same inputs after the
  production result, store comparison row (engine, score delta,
  criteria delta, latency, cost) in scan_engine_evals, never
  shown to user. Decision + logging exist; execution waits for
  eval storage so quota is never burned silently.
- Evaluation: same-input comparison dashboard from provenance +
  eval rows, anchor set regression gate before any rollout
  increase, automatic rollback if failure rate or score drift
  crosses threshold.
- Admin UI for scoring_engine config in /admin/settings.

## Rollout playbook
1. Shadow first, compare on real inputs.
2. 1-5% rollout, targeted platform/cohort.
3. Watch failure code mix, latency, score distribution.
4. Raise percent in steps; rollback is one config edit or
   SCORE_ENGINE_FORCE=hybrid-v6.
