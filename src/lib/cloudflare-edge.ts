import { createHash, createHmac } from "node:crypto";

/** Cloudflare improvements behind env flags. Nothing here changes
 *  behaviour until the matching env vars exist in Vercel. Vercel
 *  stays origin; Cloudflare is DNS/cache/R2/Turnstile/analytics. */

export interface CloudflareReadiness {
  apiToken: boolean; accountId: boolean; r2: boolean;
  r2PublicMedia: boolean; turnstile: boolean;
  turnstileEnforced: boolean; webAnalytics: boolean;
}

export function cloudflareReadiness(env: NodeJS.ProcessEnv = process.env): CloudflareReadiness {
  return {
    apiToken: Boolean(env.CLOUDFLARE_API_TOKEN || env.CF_API_TOKEN),
    accountId: Boolean(env.CLOUDFLARE_ACCOUNT_ID),
    r2: Boolean(env.CLOUDFLARE_ACCOUNT_ID && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY && env.R2_BUCKET),
    r2PublicMedia: Boolean(env.NEXT_PUBLIC_MEDIA_BASE_URL),
    turnstile: Boolean(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY && env.TURNSTILE_SECRET_KEY),
    turnstileEnforced: env.TURNSTILE_ENFORCE === "1",
    webAnalytics: Boolean(env.NEXT_PUBLIC_CF_WEB_ANALYTICS_TOKEN),
  };
}

/** Public image delivery: when NEXT_PUBLIC_MEDIA_BASE_URL points at
 *  an R2 custom domain (media.mewmax.xyz), /images/x.webp is served
 *  from R2 edge with zero egress. Unset = same-origin, unchanged. */
export function mediaUrl(path: string, env: NodeJS.ProcessEnv = process.env): string {
  const base = env.NEXT_PUBLIC_MEDIA_BASE_URL?.replace(/\/$/, "");
  if (!base || !path.startsWith("/images/")) return path;
  return `${base}${path}`;
}

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
const hmac = (key: Buffer | string, s: string) => createHmac("sha256", key).update(s).digest();

/** R2 S3-compatible presigned URL (SigV4), no SDK dependency.
 *  Scan design: phone PUTs front/side direct to private bucket,
 *  server GETs by key, object deleted after scoring. No base64
 *  through Vercel, no 4.5MB wall, resumable on weak network. */
export function r2PresignedUrl(opts: {
  method: "PUT" | "GET" | "DELETE"; key: string; expiresSeconds?: number;
  accountId: string; accessKeyId: string; secretAccessKey: string;
  bucket: string; now?: Date;
}): string {
  const now = opts.now ?? new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const host = `${opts.accountId}.r2.cloudflarestorage.com`;
  const uri = `/${opts.bucket}/${opts.key.split("/").map(encodeURIComponent).join("/")}`;
  const scope = `${date}/auto/s3/aws4_request`;
  const params = new URLSearchParams({
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${opts.accessKeyId}/${scope}`,
    "X-Amz-Date": amzDate,
    "X-Amz-Expires": String(opts.expiresSeconds ?? 600),
    "X-Amz-SignedHeaders": "host",
  });
  const canonical = [opts.method, uri, params.toString(), `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const kDate = hmac(`AWS4${opts.secretAccessKey}`, date);
  const kRegion = hmac(kDate, "auto");
  const kService = hmac(kRegion, "s3");
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  return `https://${host}${uri}?${params.toString()}&X-Amz-Signature=${signature}`;
}

export function r2ScanUploadUrls(userId: string, scanRequestId: string, env: NodeJS.ProcessEnv = process.env) {
  const r = cloudflareReadiness(env);
  if (!r.r2) return null;
  const base = {
    accountId: env.CLOUDFLARE_ACCOUNT_ID!, accessKeyId: env.R2_ACCESS_KEY_ID!,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY!, bucket: env.R2_BUCKET!,
  };
  const prefix = `scans/${userId}/${scanRequestId}`;
  return {
    frontKey: `${prefix}/front.jpg`, sideKey: `${prefix}/side.jpg`,
    frontPutUrl: r2PresignedUrl({ ...base, method: "PUT", key: `${prefix}/front.jpg` }),
    sidePutUrl: r2PresignedUrl({ ...base, method: "PUT", key: `${prefix}/side.jpg` }),
    expiresSeconds: 600,
  };
}

/** Turnstile server verification. Enforced only when
 *  TURNSTILE_ENFORCE=1, so adding keys never breaks support
 *  before the client widget ships. */
export async function verifyTurnstile(token: string | null, ip?: string, env: NodeJS.ProcessEnv = process.env): Promise<boolean> {
  if (env.TURNSTILE_ENFORCE !== "1") return true;
  if (!env.TURNSTILE_SECRET_KEY || !token) return false;
  try {
    const body = new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", { method: "POST", body });
    const data = (await res.json()) as { success?: boolean };
    return data.success === true;
  } catch { return false; }
}

/** Scan object keys are issued only as
 *  scans/<userId>/<scanRequestId>/<file>. A key is valid for a
 *  caller only under their own user id + this scan request id,
 *  with one safe filename segment (no traversal, no nesting). */
function isValidOwnedKey(
  key: unknown, prefix: string
): key is string {
  if (typeof key !== "string" || !key.startsWith(prefix)) return false;
  const file = key.slice(prefix.length);
  return /^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(file) && !file.includes("..");
}

export function isValidScanKey(
  key: unknown, userId: string, scanRequestId: string
): key is string {
  if (!userId || !scanRequestId) return false;
  return isValidOwnedKey(key, `scans/${userId}/${scanRequestId}/`);
}

/** Meal photo direct upload (same private bucket, own prefix):
 *  phone PUTs one photo to meals/<userId>/<mealRequestId>/meal.jpg,
 *  /api/meal-ai fetches it, analyses, and ALWAYS deletes the object
 *  (privacy — meal photos are never kept). Base64 stays the fallback
 *  when R2 env is absent. */
export function r2MealUploadUrl(userId: string, mealRequestId: string, env: NodeJS.ProcessEnv = process.env) {
  const base = r2Base(env);
  if (!base) return null;
  const mealKey = `meals/${userId}/${mealRequestId}/meal.jpg`;
  return {
    mealKey,
    mealPutUrl: r2PresignedUrl({ ...base, method: "PUT", key: mealKey }),
    expiresSeconds: 600,
  };
}

/** A meal key is valid for a caller only under their own user id.
 *  When mealRequestId is given it must match too; when omitted the
 *  request id is read back out of the key (sanitised shape only),
 *  so the phone can send mealKey alone. */
export function mealRequestIdFromKey(key: unknown, userId: string): string | null {
  if (typeof key !== "string" || !userId) return null;
  const prefix = `meals/${userId}/`;
  if (!key.startsWith(prefix)) return null;
  const rest = key.slice(prefix.length);
  const slash = rest.indexOf("/");
  if (slash <= 0) return null;
  const requestId = rest.slice(0, slash);
  if (requestId.length < 8 || requestId.length > 80) return null;
  if (!/^[A-Za-z0-9._-]+$/.test(requestId) || requestId.includes("..")) return null;
  return isValidOwnedKey(key, `${prefix}${requestId}/`) ? requestId : null;
}

export function isValidMealKey(
  key: unknown, userId: string, mealRequestId?: string | null
): key is string {
  const fromKey = mealRequestIdFromKey(key, userId);
  if (!fromKey) return false;
  return !mealRequestId || mealRequestId === fromKey;
}

function r2Base(env: NodeJS.ProcessEnv) {
  if (!cloudflareReadiness(env).r2) return null;
  return {
    accountId: env.CLOUDFLARE_ACCOUNT_ID!, accessKeyId: env.R2_ACCESS_KEY_ID!,
    secretAccessKey: env.R2_SECRET_ACCESS_KEY!, bucket: env.R2_BUCKET!,
  };
}

export type R2FetchResult =
  | { ok: true; base64: string; bytes: number; contentType: string | null }
  | { ok: false; code: "r2_unavailable" | "r2_fetch_failed" | "payload_too_large"; status: number | null };

/** Fetch a private R2 object as base64 with a hard byte cap and
 *  timeout. Streams and aborts past the cap, so a hostile or
 *  accidental huge object never lands whole in memory. */
export async function fetchR2ObjectBase64(
  key: string,
  opts: {
    env?: NodeJS.ProcessEnv; maxBytes: number; timeoutMs?: number;
    fetchImpl?: typeof fetch;
  }
): Promise<R2FetchResult> {
  const env = opts.env ?? process.env;
  const base = r2Base(env);
  if (!base) return { ok: false, code: "r2_unavailable", status: null };
  const doFetch = opts.fetchImpl ?? fetch;
  try {
    const url = r2PresignedUrl({ ...base, method: "GET", key, expiresSeconds: 300 });
    const res = await doFetch(url, { signal: AbortSignal.timeout(opts.timeoutMs ?? 10_000) });
    if (!res.ok) return { ok: false, code: "r2_fetch_failed", status: res.status };
    const declared = Number(res.headers.get("content-length"));
    if (Number.isFinite(declared) && declared > opts.maxBytes) {
      return { ok: false, code: "payload_too_large", status: res.status };
    }
    const chunks: Buffer[] = [];
    let total = 0;
    if (res.body) {
      const reader = res.body.getReader();
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > opts.maxBytes) {
          await reader.cancel().catch(() => undefined);
          return { ok: false, code: "payload_too_large", status: res.status };
        }
        chunks.push(Buffer.from(value));
      }
    } else {
      const buf = Buffer.from(await res.arrayBuffer());
      total = buf.byteLength;
      if (total > opts.maxBytes) {
        return { ok: false, code: "payload_too_large", status: res.status };
      }
      chunks.push(buf);
    }
    if (total === 0) return { ok: false, code: "r2_fetch_failed", status: res.status };
    return {
      ok: true, base64: Buffer.concat(chunks).toString("base64"),
      bytes: total, contentType: res.headers.get("content-type"),
    };
  } catch {
    return { ok: false, code: "r2_fetch_failed", status: null };
  }
}

/** Delete a private R2 object (signed DELETE). Best-effort:
 *  never throws; false means not configured or delete failed.
 *  A 404 counts as deleted (already gone). */
export async function deleteR2Object(
  key: string,
  opts: { env?: NodeJS.ProcessEnv; timeoutMs?: number; fetchImpl?: typeof fetch } = {}
): Promise<boolean> {
  const base = r2Base(opts.env ?? process.env);
  if (!base) return false;
  try {
    const url = r2PresignedUrl({ ...base, method: "DELETE", key, expiresSeconds: 300 });
    const res = await (opts.fetchImpl ?? fetch)(url, {
      method: "DELETE", signal: AbortSignal.timeout(opts.timeoutMs ?? 5_000),
    });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

/** Fast health payload: booleans only, no secrets, no DB probe.
 *  scanJobsConfigured is "unknown" because proving the scan_jobs
 *  table exists needs a DB read, which health must never wait on. */
export function buildHealthPayload(
  env: NodeJS.ProcessEnv = process.env, now: Date = new Date()
) {
  return {
    ok: true,
    service: "mewmax-web",
    time: now.toISOString(),
    cloudflare: cloudflareReadiness(env),
    paidKeyConfigured: Boolean(env.SCORE_GEMINI_API_KEY?.trim()),
    scanJobsConfigured: "unknown" as const,
  };
}
