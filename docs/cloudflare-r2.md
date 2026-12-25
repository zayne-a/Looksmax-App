# Cloudflare and R2 improvements, no full migration

Vercel stays origin. Cloudflare layers on top. Every item below is
env-flagged in src/lib/cloudflare-edge.ts and disabled until set.

## Live in code now
- Readiness flags in admin control API: apiToken, accountId, r2,
  r2PublicMedia, turnstile, turnstileEnforced, webAnalytics.
- mediaUrl(): /images/* rewrites to NEXT_PUBLIC_MEDIA_BASE_URL
  (R2 custom domain media.mewmax.xyz) when set, zero egress.
- R2 SigV4 presigned PUT/GET, no SDK. Scan design: phone uploads
  front/side direct to private bucket, server reads by key, object
  deleted after scoring. Kills base64 through Vercel and 4.5MB wall.
- Turnstile verify helper, enforced only with TURNSTILE_ENFORCE=1.
- Cloudflare Web Analytics beacon in layout when token env set.
- Next image AVIF/WebP, remote patterns media.mewmax.xyz, *.r2.dev.

## Exact setup, in order
1. Cloudflare zone mewmax.xyz, nameservers at Hostinger.
2. Vercel domains mewmax.xyz, www, ad.mewmax.xyz. DNS to Vercel,
   SSL Full Strict, cache rules in cloudflare-front-door.md.
3. R2: create private bucket mewmax-private and public bucket
   mewmax-media. R2 API token Object Read and Write, scoped.
   Vercel env: CLOUDFLARE_ACCOUNT_ID, R2_ACCESS_KEY_ID,
   R2_SECRET_ACCESS_KEY, R2_BUCKET=mewmax-private.
4. Public media: connect media.mewmax.xyz to mewmax-media,
   copy public/images into bucket under images/, set
   NEXT_PUBLIC_MEDIA_BASE_URL=https://media.mewmax.xyz, redeploy,
   verify, then images serve from R2 edge.
5. Scan direct upload: LIVE in code 2026-12-25. Native POSTs
   /api/score-upload-url (Supabase bearer, {scanRequestId}) ->
   signed PUT urls + frontKey/sideKey, or 503 r2_unavailable.
   Phone PUTs photos, POSTs /api/score-ai with frontKey/sideKey
   instead of photo/sidePhoto. Server validates keys belong to
   user+scanRequestId, fetches with caps, scores, deletes objects
   after scoring/job finish. transport r2/base64 logged and
   returned. Base64 stays fallback until phone proof passes.
   GET /api/health: no auth, readiness booleans only, no-store.
6. Turnstile: create widget for mewmax.xyz, set site and secret
   keys, ship client widget on support/contact, then
   TURNSTILE_ENFORCE=1.
7. Web Analytics: add site in Cloudflare, set
   NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN, redeploy.
8. Access: protect ad.mewmax.xyz, owner email only, then
   ADMIN_HOSTS=ad.mewmax.xyz and ADMIN_HOST_ENFORCEMENT=on.

## Checked 2026-12-25
Local Cloudflare token is active but has no R2 permission and sees
no zones. It cannot create buckets or DNS. New scoped token or
dashboard steps above are required. No credentials invented.

## Meal photo direct upload (2026-12-25)
- POST /api/meal-upload-url (Supabase bearer, Pro/admin only,
  optional {mealRequestId}) -> signed PUT url + mealKey
  meals/<userId>/<mealRequestId>/meal.jpg, maxBytes 3,000,000,
  or 503 r2_unavailable (phone keeps base64 photoBase64).
- POST /api/meal-ai accepts mealKey (+ optional mealRequestId;
  ownership proven from the key prefix, mismatch = 400
  meal_key_invalid and nothing is deleted). Server fetches with
  the same byte cap (413 meal_photo_too_large), analyses, and
  ALWAYS deletes the object in a finally — success, cap, cache
  hit and AI failure alike. Meal photos are never kept.
- Orphan safety: an upload never submitted to meal-ai is not
  deleted by the server; set a bucket lifecycle rule expiring
  meals/ (and scans/) after 1 day as the backstop.
- Nutrition now carries fibreG end to end (food DB, label OCR,
  Open Food Facts fiber_100g, day summary) and every meal item
  carries portionConfidence (AI-stated, else derived from the
  gram-range width). Unknown fibre on a label stays null.
