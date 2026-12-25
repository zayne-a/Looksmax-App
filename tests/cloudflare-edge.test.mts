import assert from "node:assert";
import { cloudflareReadiness, mediaUrl, r2PresignedUrl, r2ScanUploadUrls } from "../src/lib/cloudflare-edge.ts";

const empty = {} as unknown as NodeJS.ProcessEnv;
assert.deepEqual(cloudflareReadiness(empty), { apiToken:false, accountId:false, r2:false, r2PublicMedia:false, turnstile:false, turnstileEnforced:false, webAnalytics:false });
assert.equal(mediaUrl("/images/hero.webp", empty), "/images/hero.webp");
assert.equal(mediaUrl("/images/hero.webp", { NEXT_PUBLIC_MEDIA_BASE_URL: "https://media.mewmax.xyz/" } as unknown as NodeJS.ProcessEnv), "https://media.mewmax.xyz/images/hero.webp");
assert.equal(mediaUrl("/icon.svg", { NEXT_PUBLIC_MEDIA_BASE_URL: "https://media.mewmax.xyz" } as unknown as NodeJS.ProcessEnv), "/icon.svg");
assert.equal(r2ScanUploadUrls("u1", "s1", empty), null);
const url = r2PresignedUrl({ method:"PUT", key:"scans/u1/s1/front.jpg", accountId:"acct", accessKeyId:"AK", secretAccessKey:"SK", bucket:"mewmax-private", now:new Date("2026-12-25T00:00:00Z") });
assert.ok(url.startsWith("https://acct.r2.cloudflarestorage.com/mewmax-private/scans/u1/s1/front.jpg?"));
assert.ok(url.includes("X-Amz-Signature=") && url.includes("X-Amz-Expires=600"));
console.log("cloudflare-edge tests pass");
