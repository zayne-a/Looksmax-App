# OpenRouter routing

Status: local code only until the account is funded, keys are set
in Vercel Production env, privacy copy is approved, and the build
is deployed and phone-proved. Absent keys mean Gemini only.

## Lanes

| Lane | Primary | Fallback | Behind |
| --- | --- | --- | --- |
| Coach (native and web) | Qwen4-35B-A3B, coach key | GPT-6 Luna, fallback key | Gemini coach ladder |
| Plan (plan-ai, premium plan, weekly plan) | Qwen4-35B-A3B, plan key | GPT-6 Luna, fallback key | Gemini ladder, then generic chain where it already existed |
| Meal and label | Qwen4-35B-A3B, meal key | GPT-6 Luna, fallback key | Gemini meal hedge |
| Face scan | Gemini only | Gemini only | Never OpenRouter |
| Max support | Free Gemini | Qwen3.7 Flash, Max key | No Luna; busy reply if both fail |

Separate capped OpenRouter keys per job:
`OPENROUTER_COACH_API_KEY`, `OPENROUTER_PLAN_API_KEY`,
`OPENROUTER_MEAL_API_KEY`, `OPENROUTER_FALLBACK_API_KEY`,
`OPENROUTER_MAX_API_KEY`.
No shared key. The old shared `OPENROUTER_API_KEY` free-tier
route was removed from the generic fallback chain.

## Provider pinning

Every OpenRouter request sends provider `only` and `order` with
the reviewed allowlist, `allow_fallbacks: false`,
`require_parameters: true`, `data_collection: "deny"` and
`zdr: true` unless routing explicitly relaxes ZDR. Reasoning is
off (`effort: "none"`, excluded from responses).

Reviewed 2026-12-30 against the OpenRouter endpoints API and
ZDR endpoint list:

- `qwen/qwen4-35b-a3b`: `featherless/bf16` first for bf16
  precision, then `modal/fp8`, then `primeintellect/fp8`. All
  three are ZDR endpoints with `safety_retention: false` and
  structured-output support. Cheaper or unstable hosts are not
  allowlisted.
- `openai/gpt-6-luna`: `openai` only. The ZDR list carries it
  with `safety_retention: true`, so account privacy must allow
  safety retention for OpenAI or Luna fails closed to Gemini.
  Temperature is not sent to Luna because the pinned endpoint
  does not list it as supported.
- `qwen/qwen3.7-flash` on `alibaba` is the Max fallback and
  remains configurable for paid lanes. It has no ZDR endpoint:
  paid lanes fail closed while ZDR is required, and the Max
  fallback explicitly relaxes ZDR for this model only
  (Alibaba retains 30 days, no training). Switching `maxModel`
  to `qwen4` restores ZDR for Max automatically.

Provider allowlists can be overridden with
`OPENROUTER_QWEN4_PROVIDERS`, `OPENROUTER_QWEN37_PROVIDERS` and
`OPENROUTER_LUNA_PROVIDERS` (comma separated slugs).

Max fallback timing: Gemini primary gets a tight 10s
first-token budget when the Max key is configured. Quota,
server and empty failures fall through immediately; a hung
Gemini path hands over to Qwen3.7 at 10s. Max output stays
1024 tokens at temperature 0.4, caps and streaming unchanged.

## Precision settings

- Coach temperature 0.55: lower than the old Gemini 0.7 to cut
  random drift in advice and numbers, high enough for natural
  voice. Output cap stays 4096 tokens.
- Plan temperature 0.3 with fixed seed 42. Strict JSON schema
  for plan-ai and weekly plan; existing server validators and
  plan gates remain authority. One repair attempt maximum, then
  Luna, then Gemini.
- Meal and label temperature 0 with fixed seed 42, strict JSON
  schema, quality gate unchanged, deterministic nutrition maths
  unchanged. R2 meal objects are still always deleted.
- Every attempt logs job, model, provider allowlist, provider
  returned, status, latency, token counts and estimated cost.
  Prompts, photos, memory and keys are never logged.

## Switching and rollback

Admin control API (`POST /api/admin/control`, settings.edit):

- `setAiRouting` with any of `enabled`, `coach`, `plan`, `meal`
  (`openrouter` or `gemini`), `coachModel`, `planModel`,
  `mealModel` (`qwen4`, `qwen37` or `luna`), `maxFallback`,
  `maxModel`, `lunaFallback`, `requireZdr`. Stored in app_settings key `ai_routing`, cached
  30 seconds in each instance.
- `rollbackAiRouting` sets Coach, plan and meal back to Gemini
  and turns the Max OpenRouter fallback off.
- `OPENROUTER_DISABLED=1` in env is the instant kill switch and
  wins over the admin setting.
- Env model overrides `OPENROUTER_COACH_MODEL`,
  `OPENROUTER_PLAN_MODEL`, `OPENROUTER_MEAL_MODEL` win over the
  admin model choice.

Example meal switch if Qwen4 meal recognition is weak: set
`mealModel` to `luna` through `setAiRouting`, or set
`OPENROUTER_MEAL_MODEL=luna` and redeploy. No code change.

## Guards

Per-instance daily guard, IST day: 20000 attempts and 50 USD
estimated spend by default, overridable with
`OPENROUTER_DAILY_ATTEMPT_CAP` and
`OPENROUTER_DAILY_SPEND_CAP_USD`. This is a best-effort brake;
the hard brakes are per-key credit caps on the OpenRouter
account plus existing per-user route caps. A circuit breaker
opens for 60 seconds after 3 consecutive failures per job and
model. Concurrency is capped at 6 OpenRouter calls per instance.
