# MewMax Gemini capacity economics

Date: 2026-12-14. Decision held: keep free Gemini until serious customers.
Model code: `src/lib/ai-capacity.ts`, tests: `tests/ai-capacity.test.mts`.
No keys were read, no quota was probed, no API calls were made.

## The one-line answer

Free Gemini is a **Flash-request** ceiling, not a user ceiling: one free
Google project sustains about **12 face scans/day, 13 meal photos/day, or
2.3 premium plans/day**, but about **318 coach/support messages/day** and
292 daily-task builds/day. Chat scales on free; vision and plan
generation do not. At 200 scans/day the app already needs ~28 free
projects across pools; at 1,000 scans/day ~136. That is the paid-switch
wall, and it arrives long before the paid bill hurts (about $290/mo at
the 200-scan scenario, Jan-2027 prices).

## Official limits used (with uncertainty)

Google does not publish a fixed per-model free-tier grid; its rate-limit
docs say limits are per project (not per key), measured in RPM / input
TPM / RPD, RPD resets midnight Pacific, and "specified rate limits are
not guaranteed". The numbers below are the example quotas repeatedly
read in AI Studio for these exact models in Oct-Dec 2026 (multiple
independent readings, including Google forum posts quoting their own
dashboards). **Verify against each project's AI Studio rate-limit page
before trusting them; a project can show different numbers.**

| Model | Free RPM | Free input TPM | Free RPD | Paid Tier 1 (reported) |
|---|---|---|---|---|
| gemini-3.6-flash | 5 | 250,000 | 20 | ~1,000 RPM / 10,000 RPD |
| gemini-3.8-flash | 5 | 250,000 | 20 | ~1,000 RPM / 2M TPM / 10,000 RPD |
| gemini-3.5-flash-lite | 10-15 (reports conflict) | 250,000 | 500 | ~4,000 RPM / 150,000 RPD |

Paid tiers: Tier 1 = active billing linked (usually instant), $250/mo
billing-account cap, $10 spend per rolling 10 minutes. Tier 2 = $100
paid + 3 days ($2,000/mo). Tier 3 = $1,000 paid + 30 days
($20,000+/mo). One paid project therefore replaces roughly **500 free
projects** of Flash RPD.

Prices (USD per 1M tokens, Google list, read Dec 2026): 3.6/3.8 Flash
$0.75 in / $3.75 out through 2026-12-31, **doubling to $1.50 / $7.50 on
2027-01-01**; 3.5 Flash-Lite $0.30 / $2.50 (no rise listed). Output
price includes thinking tokens. Images tokenize at 258 tokens per
768x768 tile. OpenAI comparison (Dec 2026 list): gpt-6-luna $0.10/$0.50,
gpt-6.1-terra $1.00/$5.00, gpt-6.2-sol $2.00/$10.00 (gpt-5 family shut
down 2026-12-11).

## What the code actually burns (inspected, not assumed)

Pools (isolation boundaries, already good): `GEMINI_API_KEYS` shared by
score-ai, plan-ai, plan and web coach; `MEAL_GEMINI_API_KEYS` dedicated
to meal-ai when set; `SUPPORT_GEMINI_API_KEYS` dedicated to support
**and the native coach** (native coach posts to /api/support
mode=coach, not /api/coach). Until dedicated meal keys exist, meal-ai
borrows exactly one main-pool key (the last deduped key), so meal
capacity is one project (~13 photos/day effective) and at most one
scan project is affected. The shared pool is the weak point: scans,
premium plans and weekly tasks all draw the same Flash buckets.

Per-lane routing and attempt tax:

- **Face scan** (`/api/score-ai`): 3.6 lead, 3.8 escalation, up to 8
  keys, 25s/attempt, 55s deadline, no Lite fallback (by design). A 429
  abandons the key, so the 3.8 bucket on the same project is **never**
  reached for quota reasons: 20 scans/project/day nominal, not 40.
  Client caches per photo hash (local + Supabase), so a re-scan of the
  same photo is free; a new photo always burns. **No per-user daily
  cap** — any signed-in account can drain the pool. This is the main
  abuse leak.
- **Premium plan** (`/api/plan`): 5 parallel jobs (frame + 4 sections)
  on 3.8 lead / 3.6 fallback, plus a possible full background re-run.
  One plan = 5-10 Flash requests. Most expensive lane per project.
  Falls back to Groq/NVIDIA/OpenRouter/Cloudflare free chains, then to
  the deterministic stub — graceful, but quality drops silently.
- **Weekly tasks** (`/api/plan-ai`): 3.6 lead (max 5 keys, stops after
  2 consecutive quota errors), one Lite fallback attempt. Native client
  retries once after 5s. No server per-user cap.
- **Daily tasks** (`/api/plan-ai` mode=daily): Lite lead, Flash
  fallback, cached per day client-side. Server does not enforce
  1/day. Cheap lane (500 RPD bucket).
- **Web coach** (`/api/coach`): Lite **hedged across 2 keys in
  parallel** — every message burns 2 attempts (loser cancelled, still
  counted). 40 msgs/user/day DB cap. Escalates Lite -> 3.6 -> 3.8.
- **Native coach + support** (`/api/support`): Lite then 3.6, iterating
  **all keys x both models** with no cooldown, no round-robin, no
  attempt cap — a bad day burns every key's Flash bucket interleaved
  (key1 Lite, key1 Flash, key2 Lite...). Coach 40/user/day; public
  support 60/day per IP, in-memory only (resets on cold start, shared
  NATs collide). Largest prompt in the app (~9k input tokens/message:
  system knowledge base + history + account context).
- **Meal photo** (`/api/meal-ai`): 3.8 lead (smartest current Flash),
  3.6 only after lead failure, never hedged in parallel on the
  borrowed single key; dedicated keys hedge max 4/request.
  6 photos/user/day persisted cap, per-photo hash cache, barcode mode
  uses no AI. Best-guarded lane.
- **No usage metrics anywhere**: no route reads `usageMetadata`, so
  real token burn, attempt multipliers and quota-failure rates are
  currently unmeasured. All attempt taxes below are estimates.

Token estimates per attempt (prompt chars/4 from source + image tiles):
face ~5.0k in / 0.8k out; meal ~1.5k/0.5k; coach/support ~9k/0.4k;
daily ~4k/2.2k; weekly ~4k/3k; plan job ~5k/3k. TPM (250k/min) never
binds before RPM at these sizes; RPD binds first everywhere.

## Real capacity per free project

Nominal RPD x 70% usable reserve / attempt tax:

| Lane | Nominal/day | Effective/day | Burst/min |
|---|---|---|---|
| Face scans | 20 | **12.2** | 4.3 |
| Meal photos | 20 | **12.7** | 4.5 |
| Premium plans | 20 (5 jobs each) | **2.3** | 0.8 |
| Weekly tasks | 20 | 11.7 | 4.2 |
| Daily tasks | 500 | 291.7 | 8.3 |
| Native coach + support msgs | 500 | **318.2** | 9.1 |
| Web coach msgs (hedged) | 500 | 175.0 | 5.0 |

One project carries separate buckets per model, so a pool needs the
**max** across its model buckets, not the sum. The shared pool's 3.6
bucket (scans + weekly) is almost always the max.

## Scenarios

Assumptions: meals 2/Pro-DAU/day, coach 5 msgs/Pro-DAU/day, daily
tasks 1/Pro-DAU/day, weekly tasks ride with each new plan, web coach
unused (native is the live surface).

| Scenario | Scans/d | Pro DAU | New plans/d | Shared projects | Meal projects | Support projects | Total free projects | Paid Gemini $/mo (Jan-27) | (Dec-26) |
|---|---|---|---|---|---|---|---|---|---|
| S1 early | 50 | 10 | 5 | 5 | 2 | 1 | **8** | $70 | $41 |
| S2 traction | 200 | 50 | 20 | 19 | 8 | 1 | **28** | $290 | $169 |
| S3 serious | 1,000 | 250 | 100 | 91 | 40 | 5 | **136** | $1,445 | $841 |
| S4 scale | 5,000 | 1,000 | 500 | 454 | 158 | 19 | **631** | $6,912 | $3,943 |

Reading: S1 is roughly where a ~9-account shared pool (per the
2026-10-21 comment in `ai-providers.ts`; current pool size not verified
— keys were not read) already sits. S2 needs project farming at a
scale that is operationally silly and terms-risky (below). The paid
bill at S2 is smaller than one month of a single yearly subscriber
cohort's revenue at any plausible conversion; capacity, not cost, is
the trigger.

Paid unit costs (Jan-2027, attempt tax included): face scan $0.0155,
meal $0.0066, coach/support msg $0.0041, daily tasks $0.0080, weekly
tasks $0.0342, premium plan $0.18. Dec-2026 Flash lanes are half that.
Against $4.99/mo / $29.99/yr Pro: a heavy Pro (daily tasks + 2 meals +
5 coach msgs daily) costs about $1.30/mo in AI at Jan-2027 prices —
viable, but the premium-plan generation ($0.18, possibly x2 with the
background re-run) and any free-scan volume are the margin watch items.
OpenAI at the same token sizes: face scan ~$0.001 on gpt-6-luna,
~$0.009 on gpt-6.1-terra — cheaper, but **not drop-in for scoring**
(the PSL calibration is frozen to Gemini Flash behaviour; a provider
swap reopens score validation) and image tokenization differs.

## Failure triggers — switch to paid when ANY fires

1. **Privacy (already firing in principle):** free-tier (Unpaid
   Services) inputs may be used to improve Google products and read by
   human reviewers; Google advises against submitting sensitive or
   personal data. The published privacy page says scan photos are
   "never used to train models". Those cannot both be true on free
   tier. EEA/Switzerland/UK use also requires Paid Services terms.
   This is a customer-trust/legal trigger, independent of capacity.
2. Sustained use above 70% of effective capacity 3 days running.
3. Quota-caused scan failures above 2% of scan attempts in a day
   (needs the metrics below to even see).
4. More than 10 free projects in any pool. Rotating across many free
   projects/accounts to combine allowances risks Google's
   anti-circumvention terms (API Terms 2(d); Cloud ToS bars multiple
   projects/accounts used to avoid fees or circumvent quotas) and
   account-level enforcement that could take every pool down at once.
5. A launch/marketing spike forecast above 2x current daily scans
   (RPM 5/project also caps burst: 100 scans in one minute needs ~23
   projects' RPM even if RPD remains).
6. First serious paying cohort — the standing decision.

Switch mechanics: link billing to **one** project (Tier 1 lands
~10,000 Flash RPD + 150,000 Lite RPD, $250/mo cap, $10/10-min spend
cap), point the shared pool at it first (scans/plans are the wall),
keep meal/support isolation as separate paid projects or budget-capped
keys, set a project spend cap, and keep the free pools only as
503-outage fallback — not as quota overflow.

## Reserve and isolation recommendations

- Keep the three-pool isolation; split the shared pool further when
  paid: scans get their own project/budget so plan generation can
  never starve the free-scan funnel.
- Hold 30% RPD reserve (the model already does); never plan to 100%.
- Add per-user daily caps where missing before any growth push:
  score-ai (e.g. 3 free / 10 Pro scans/day — product call), plan-ai
  daily+weekly server-side, /api/plan regenerations.
- Fix attempt-tax leaks: web-coach hedging (2x burn for latency),
  support route's all-keys x both-models loop (add cooldown +
  round-robin + Lite-only until Lite quota is proven gone), plan
  background re-run (only re-run missing sections).
- Metrics to add (nonvisual, log-only): per attempt — route, model,
  pool index (never key material), status class (ok/429/403/503/
  timeout/bad-json), latency, `usageMetadata` prompt/candidate/thought
  tokens. Daily rollup vs this model's effective capacity; alert at
  70%. Without this, triggers 2-3 are invisible.

## Uncertainty

- Free quotas are example readings, not a Google guarantee; each
  project's AI Studio page is truth and quotas have been cut before
  without notice. If Flash RPD is actually higher on these projects,
  project counts scale down proportionally — the shape (Flash wall,
  Lite headroom, plan jobs expensive) does not change.
- Attempt taxes (1.1-1.2, hedge 2.0, plan 6.0) and token sizes are
  estimates from code; no production usage data exists to calibrate
  them. Thinking-token volume is the biggest unknown in paid cost.
- Whether failed attempts (503/timeout/bad JSON) consume RPD is
  assumed yes; if Google only counts successes, effective capacity is
  up to ~15% higher.
- Current pool sizes/project mapping were not inspected (no key
  values); if several keys share one project, real capacity is lower
  than key count suggests — the plan-ai comment "the keys share few
  projects" hints exactly at this.
- Scenario mixes (meals/coach per Pro, plan conversion) are stated
  assumptions, not measured behaviour.
