# MewMax blog queue

Cadence: one detailed post every few days to weekly. Quality over quantity.
Never daily filler. Publish silently, report only failure.

## How to publish

1. Pick the next unchecked topic below. Check `src/lib/blog.ts` first so
   nothing repeats.
2. Write 1,200+ words in `src/lib/blog.ts` as a new `BLOG_POSTS` entry,
   newest first. Real app images only. Host new images on R2 media
   (media.mewmax.xyz) and reference by URL; do NOT add new data URIs
   (deployment storage hit 10GB on 25 Dec 2026). en-GB spelling.
3. No invented users, ratings, accuracy, downloads or earnings. Portion
   and macro maths must reconcile. No medical claims. Prices only if
   verified current in the app.
4. Internal links: guides, learn, vault, creator, how-the-scan-works.
   FAQ block on every post. Keywords from real search intent.
5. `npm run build` must pass. Push changed files to zayne-a/looksmax-app
   main via GitHub MCP push-files, verify remote files have no stray
   first-line summary, then verify https://mewmax.xyz/blog and the post
   URL live, plus sitemap and /blog/feed.xml contain the slug.
6. Tick the topic here with date and slug.

## Queue

- [x] 2026-12-25 Meal scan feature: how AI meal scanning works, macro and
  calorie tracker, debloat check (`how-ai-meal-scanning-works`)
- [x] 2026-12-29 Community: challenges, debloat challenge, climbing
  together honestly (`mewmax-community-debloat-challenge`)
- [ ] AI coach: one coach brain, scan review, fresh daily routine,
  conversation changes the plan
- [ ] Creator earning: how the creator programme works, templates,
  portal, honest terms, no invented payouts
- [ ] PSL scale explained: score out of 8, Potential, every point earned
- [ ] Debloat: sodium, water, sleep and tomorrow's jaw
- [ ] Protein targets: how much, why, hitting it with meal scans
- [ ] Face scan guide: front and side photos that score fairly
- [ ] Skin, hair and leanness: the fixable levers behind Potential
- [ ] MewMax vs separate face and calorie apps: both jobs, one Pro

## Broad range, CalAI style breadth, MewMax topics

Rotate categories so the blog covers general health and looksmaxxing, not
only app features: nutrition, debloat, skin, jaw, sleep, hair, posture,
training, app features, community, coach, creator earning, comparisons
written honestly. Long detailed posts, a heading every few paragraphs, a
real image every few sections, related internal links, app CTA early and
at the end, FAQ at the close. Never copy CalAI text or images.

- [ ] Sleep and your face: puffiness, skin, appetite, morning jaw
- [ ] Skin basics that actually move a PSL score
- [ ] Jawline: leanness, posture, debloat, what mewing can and cannot do
- [ ] Hair: density, hairline, styling for your face shape
- [ ] Calorie deficit without losing muscle or face fullness
- [ ] Steps, walking and facial leanness
- [ ] Posture, neck and how profile photos change
- [ ] Water, electrolytes and debloat myths
- [ ] Eating out while tracking: photo scan plus honest corrections
- [ ] Intermittent fasting, macros and training performance

## Deployment storage rule (25 Dec 2026)

Vercel free team hit 100% of 10GB deployment storage. Cause: many
deployments, each storing full build output. Rules: batch all file
changes into ONE push per publish (never per-file pushes), no
docs-only pushes to main, images on R2 media by URL not data URIs.
Old deployments auto-delete; live site is unaffected. No Pro upgrade
needed for this.
