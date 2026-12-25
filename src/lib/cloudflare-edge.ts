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
  method: "PUT" | "GET"; key: string; expiresSeconds?: number;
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
