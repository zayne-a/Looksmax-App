import assert from "node:assert";
import { buildHealthPayload, cloudflareReadiness, deleteR2Object, fetchR2ObjectBase64, isValidMealKey, isValidScanKey, mealRequestIdFromKey, mediaUrl, r2MealUploadUrl, r2PresignedUrl, r2ScanUploadUrls } from "../src/lib/cloudflare-edge.ts";

const empty = {} as unknown as NodeJS.ProcessEnv;
assert.deepEqual(cloudflareReadiness(empty), { apiToken:false, accountId:false, r2:false, r2PublicMedia:false, turnstile:false, turnstileEnforced:false, webAnalytics:false });
assert.equal(mediaUrl("/images/hero.webp", empty), "/images/hero.webp");
assert.equal(mediaUrl("/images/hero.webp", { NEXT_PUBLIC_MEDIA_BASE_URL: "https://media.mewmax.xyz/" } as unknown as NodeJS.ProcessEnv), "https://media.mewmax.xyz/images/hero.webp");
assert.equal(mediaUrl("/icon.svg", { NEXT_PUBLIC_MEDIA_BASE_URL: "https://media.mewmax.xyz" } as unknown as NodeJS.ProcessEnv), "/icon.svg");
assert.equal(r2ScanUploadUrls("u1", "s1", empty), null);
const url = r2PresignedUrl({ method:"PUT", key:"scans/u1/s1/front.jpg", accountId:"acct", accessKeyId:"AK", secretAccessKey:"SK", bucket:"mewmax-private", now:new Date("2026-12-25T00:00:00Z") });
assert.ok(url.startsWith("https://acct.r2.cloudflarestorage.com/mewmax-private/scans/u1/s1/front.jpg?"));
assert.ok(url.includes("X-Amz-Signature=") && url.includes("X-Amz-Expires=600"));
// Scan key ownership validation
assert.equal(isValidScanKey("scans/u1/s1/front.jpg", "u1", "s1"), true);
assert.equal(isValidScanKey("scans/u1/s1/side.jpg", "u1", "s1"), true);
assert.equal(isValidScanKey("scans/u2/s1/front.jpg", "u1", "s1"), false);
assert.equal(isValidScanKey("scans/u1/s2/front.jpg", "u1", "s1"), false);
assert.equal(isValidScanKey("scans/u1/s1/../front.jpg", "u1", "s1"), false);
assert.equal(isValidScanKey("scans/u1/s1/nested/front.jpg", "u1", "s1"), false);
assert.equal(isValidScanKey("scans/u1/s1/", "u1", "s1"), false);
assert.equal(isValidScanKey(null, "u1", "s1"), false);
assert.equal(isValidScanKey("scans/u1/s1/front.jpg", "", "s1"), false);

// Meal key ownership + upload url
assert.equal(r2MealUploadUrl("u1", "mealreq1", empty), null);
assert.equal(isValidMealKey("meals/u1/mealreq1/meal.jpg", "u1"), true);
assert.equal(isValidMealKey("meals/u1/mealreq1/meal.jpg", "u1", "mealreq1"), true);
assert.equal(isValidMealKey("meals/u1/mealreq1/meal.jpg", "u1", "otherreq"), false);
assert.equal(isValidMealKey("meals/u2/mealreq1/meal.jpg", "u1"), false);
assert.equal(isValidMealKey("scans/u1/mealreq1/front.jpg", "u1"), false);
assert.equal(isValidMealKey("meals/u1/mealreq1/../meal.jpg", "u1"), false);
assert.equal(isValidMealKey("meals/u1/mealreq1/nested/meal.jpg", "u1"), false);
assert.equal(isValidMealKey("meals/u1/short/meal.jpg", "u1"), false);
assert.equal(isValidMealKey(null, "u1"), false);
assert.equal(mealRequestIdFromKey("meals/u1/mealreq1/meal.jpg", "u1"), "mealreq1");
assert.equal(mealRequestIdFromKey("meals/u2/mealreq1/meal.jpg", "u1"), null);

// Signed DELETE
const del = r2PresignedUrl({ method:"DELETE", key:"scans/u1/s1/front.jpg", accountId:"acct", accessKeyId:"AK", secretAccessKey:"SK", bucket:"mewmax-private", now:new Date("2026-12-25T00:00:00Z") });
assert.ok(del.includes("X-Amz-Signature="));

// Health shape: booleans only, no secrets, scan jobs unknown
const health = buildHealthPayload({ SCORE_GEMINI_API_KEY: "secret-value" } as unknown as NodeJS.ProcessEnv, new Date("2026-12-25T00:00:00Z"));
assert.equal(health.ok, true);
assert.equal(health.service, "mewmax-web");
assert.equal(health.time, "2026-12-25T00:00:00.000Z");
assert.equal(health.paidKeyConfigured, true);
assert.equal(health.scanJobsConfigured, "unknown");
assert.equal(health.cloudflare.r2, false);
assert.ok(!JSON.stringify(health).includes("secret-value"));
assert.equal(buildHealthPayload(empty).paidKeyConfigured, false);

const r2env = { CLOUDFLARE_ACCOUNT_ID:"acct", R2_ACCESS_KEY_ID:"AK", R2_SECRET_ACCESS_KEY:"SK", R2_BUCKET:"mewmax-private" } as unknown as NodeJS.ProcessEnv;
// Fetch: unconfigured, ok, oversize cap, HTTP failure
assert.deepEqual(await fetchR2ObjectBase64("scans/u1/s1/front.jpg", { env: empty, maxBytes: 100 }), { ok:false, code:"r2_unavailable", status:null });
const mealUpload = r2MealUploadUrl("u1", "mealreq1", r2env);
assert.ok(mealUpload);
assert.equal(mealUpload.mealKey, "meals/u1/mealreq1/meal.jpg");
assert.ok(mealUpload.mealPutUrl.includes("/mewmax-private/meals/u1/mealreq1/meal.jpg?"));
assert.ok(mealUpload.mealPutUrl.includes("X-Amz-Signature="));
const okFetch = async () => new Response(Buffer.from("jpeg-bytes"), { status:200, headers:{ "content-type":"image/jpeg" } });
const fetched = await fetchR2ObjectBase64("scans/u1/s1/front.jpg", { env: r2env, maxBytes: 100, fetchImpl: okFetch as typeof fetch });
assert.equal(fetched.ok, true);
if (fetched.ok) { assert.equal(Buffer.from(fetched.base64, "base64").toString(), "jpeg-bytes"); assert.equal(fetched.contentType, "image/jpeg"); }
const bigFetch = async () => new Response(Buffer.alloc(500), { status:200 });
assert.deepEqual(await fetchR2ObjectBase64("scans/u1/s1/front.jpg", { env: r2env, maxBytes: 100, fetchImpl: bigFetch as typeof fetch }), { ok:false, code:"payload_too_large", status:200 });
const failFetch = async () => new Response("nope", { status:404 });
assert.deepEqual(await fetchR2ObjectBase64("scans/u1/s1/front.jpg", { env: r2env, maxBytes: 100, fetchImpl: failFetch as typeof fetch }), { ok:false, code:"r2_fetch_failed", status:404 });

// Delete: unconfigured false, 204/404 true, failure false, method DELETE
assert.equal(await deleteR2Object("scans/u1/s1/front.jpg", { env: empty }), false);
let seenMethod = "";
const delFetch = async (_url: string, init?: RequestInit) => { seenMethod = init?.method ?? ""; return new Response(null, { status:204 }); };
assert.equal(await deleteR2Object("scans/u1/s1/front.jpg", { env: r2env, fetchImpl: delFetch as typeof fetch }), true);
assert.equal(seenMethod, "DELETE");
assert.equal(await deleteR2Object("scans/u1/s1/front.jpg", { env: r2env, fetchImpl: (async () => new Response(null, { status:404 })) as typeof fetch }), true);
assert.equal(await deleteR2Object("scans/u1/s1/front.jpg", { env: r2env, fetchImpl: (async () => { throw new Error("down"); }) as typeof fetch }), false);
console.log("cloudflare-edge tests pass");
