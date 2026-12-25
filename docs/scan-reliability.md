# MewMax scan reliability (2026-12-25)

## Fixed in code
- Max 2 provider attempts per scan request, sequential, different
  models: calibrated Lite primary, Flash Preview fallback. No
  8-key same-model race. Client: one early retry + one auto retry,
  same scan_request_id.
- scan_request_id end to end (header + body + failure record),
  structured JSON stage logs: auth/body ms, payload chars, plan,
  per-attempt model/key index/latency/code/finishReason/usage.
  Never photo content, tokens, keys or reasons.
- Distinct error codes: auth_missing, auth_invalid,
  auth_unavailable, bad_request, payload_too_large,
  provider_quota, provider_auth, provider_unavailable,
  provider_timeout, provider_bad_output, provider_error,
  deadline, no_keys.
- Strict Gemini responseSchema mirroring the prompt shape.
  Prompt meaning and calibration unchanged. Fallback model
  criteria are not Lite-translated; model returned and logged.
- Payload: phone front cap 1.8M chars, side 900k, total 2.7M;
  server front cap 2.4M, total 3.6M, own 413, side dropped
  before front ever fails at the Vercel 4.5 MB wall.
- Auth bounded 5s, profile 3s, model budget starts after
  auth+body. Phone Supabase cache query bounded 3s, insert 15s,
  fresh abort timer on 401 refresh.
- Idempotency: in-memory replay by user+request id and
  user+photo identity hash (10 min), plus durable scan_jobs
  when migrated.

## Durable job mode
POST /api/score-ai with mode:"job" claims a scan_jobs row, runs
in after(), returns 202. GET ?scanRequestId= polls. Disconnect
survives; stale running jobs (>100s) are reclaimable; completed
jobs replay with zero provider spend. No photo stored.
Activation: apply supabase/migrations/2026-12-25-scan-jobs.sql
in the Supabase SQL editor. Until then claim fails soft and
POST executes synchronously, exactly as before.

## Paid key drop-in
Set SCORE_GEMINI_API_KEY in Vercel env: it always leads, free
pool becomes fallback capacity only. Activation needs Zayne to
create the paid project/key and set a spend cap. No card touched.

## R2 transport (2026-12-25)
POST /api/score-upload-url (bearer) issues signed PUT urls or
503 r2_unavailable. score-ai accepts frontKey/sideKey: keys must
match scans/<userId>/<scanRequestId>/, fetch capped at the same
front/side budgets, objects deleted after scoring/job finish,
idempotency + job peek run before fetch so retries replay after
deletion. Codes r2_unavailable / r2_fetch_failed distinct from
provider codes; side fetch failure drops side, front scores.
GET /api/health fast, no auth/DB, booleans only.

## Cloudflare: ready, blocked
No wrangler config, Cloudflare account access, R2 bucket or
Queue exists in this workspace, so no migration was faked.
Ready path when account exists: phone uploads compressed photos
direct to R2 via signed URL, Worker receives object keys +
geometry + scan_request_id, Queue runs the same two-attempt
provider policy, result stored in scan_jobs (or D1), phone polls
the same GET contract. executeScoring and score-reliability
helpers port unchanged; only transport and job store swap.
