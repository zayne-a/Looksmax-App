import { r2PresignedUrl } from "./cloudflare-edge.ts";

/**
 * Private JSON object store on the existing private R2 bucket.
 * Used for team access state and blog posts: no public read path,
 * every read/write is server-side with the scoped R2 credentials.
 * Local development without R2 env falls back to .data/private-store
 * so the flows can be exercised; production fails closed.
 */

function r2Base(bucketOverride?: string) {
  const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = bucketOverride ?? process.env.R2_BUCKET;
  if (!accountId || !accessKeyId || !secretAccessKey || !bucket) return null;
  return { accountId, accessKeyId, secretAccessKey, bucket };
}

export function privateStoreConfigured(): boolean {
  return r2Base() !== null || process.env.NODE_ENV !== "production";
}

function safeKey(key: string): string {
  const clean = key.replace(/^\/+/, "");
  if (!/^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(clean) || clean.includes("..")) {
    throw new Error("invalid store key");
  }
  return clean;
}

async function localPath(key: string): Promise<string> {
  const path = await import("node:path");
  return path.join(process.cwd(), ".data", "private-store", safeKey(key));
}

async function localGet(key: string): Promise<string | null> {
  try {
    const fs = await import("node:fs/promises");
    return await fs.readFile(await localPath(key), "utf8");
  } catch {
    return null;
  }
}

async function localPut(key: string, body: string): Promise<boolean> {
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const file = await localPath(key);
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, body, "utf8");
    return true;
  } catch {
    return false;
  }
}

async function localList(prefix: string): Promise<string[]> {
  try {
    const fs = await import("node:fs/promises");
    const path = await import("node:path");
    const root = path.join(process.cwd(), ".data", "private-store");
    const dir = path.join(root, safeKey(prefix));
    const out: string[] = [];
    const walk = async (d: string): Promise<void> => {
      for (const e of await fs.readdir(d, { withFileTypes: true })) {
        const full = path.join(d, e.name);
        if (e.isDirectory()) await walk(full);
        else out.push(path.relative(root, full).split(path.sep).join("/"));
      }
    };
    await walk(dir);
    return out.sort();
  } catch {
    return [];
  }
}

async function localDelete(key: string): Promise<boolean> {
  try {
    const fs = await import("node:fs/promises");
    await fs.unlink(await localPath(key));
    return true;
  } catch {
    return false;
  }
}

export async function storeGetText(key: string): Promise<string | null> {
  const base = r2Base();
  if (!base) {
    return process.env.NODE_ENV === "production" ? null : localGet(key);
  }
  try {
    const url = r2PresignedUrl({ ...base, method: "GET", key: safeKey(key), expiresSeconds: 300 });
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000), cache: "no-store" });
    if (!res.ok) return null;
    return await res.text();
  } catch {
    return null;
  }
}

export async function storePutText(
  key: string,
  body: string,
  contentType = "application/json",
  bucketOverride?: string
): Promise<boolean> {
  const base = r2Base(bucketOverride);
  if (!base) {
    if (bucketOverride || process.env.NODE_ENV === "production") return false;
    return localPut(key, body);
  }
  try {
    const url = r2PresignedUrl({ ...base, method: "PUT", key: safeKey(key), expiresSeconds: 300 });
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body,
      signal: AbortSignal.timeout(15_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function storePutBytes(
  key: string,
  body: Uint8Array,
  contentType: string,
  bucketOverride?: string
): Promise<boolean> {
  const base = r2Base(bucketOverride);
  if (!base) return false;
  try {
    const url = r2PresignedUrl({ ...base, method: "PUT", key: safeKey(key), expiresSeconds: 300 });
    const res = await fetch(url, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: Buffer.from(body),
      signal: AbortSignal.timeout(30_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function storeDelete(key: string): Promise<boolean> {
  const base = r2Base();
  if (!base) {
    return process.env.NODE_ENV === "production" ? false : localDelete(key);
  }
  try {
    const url = r2PresignedUrl({ ...base, method: "DELETE", key: safeKey(key), expiresSeconds: 300 });
    const res = await fetch(url, { method: "DELETE", signal: AbortSignal.timeout(10_000) });
    return res.ok || res.status === 404;
  } catch {
    return false;
  }
}

/** List keys under a prefix via S3 ListObjectsV2 (signed GET on bucket). */
export async function storeList(prefix: string): Promise<string[]> {
  const base = r2Base();
  if (!base) {
    return process.env.NODE_ENV === "production" ? [] : localList(prefix);
  }
  const keys: string[] = [];
  let token: string | null = null;
  try {
    for (let page = 0; page < 20; page++) {
      const params = new URLSearchParams({
        "list-type": "2",
        prefix: safeKey(prefix),
        "max-keys": "1000",
      });
      if (token) params.set("continuation-token", token);
      // Sign manually: presigned URL helper signs object keys, listing
      // signs the bucket root with query params included.
      const url = await signedListUrl(base, params);
      const res = await fetch(url, { signal: AbortSignal.timeout(15_000), cache: "no-store" });
      if (!res.ok) return keys;
      const xml = await res.text();
      for (const m of xml.matchAll(/<Key>([^<]+)<\/Key>/g)) {
        keys.push(
          m[1]
            .replace(/&amp;/g, "&")
            .replace(/&lt;/g, "<")
            .replace(/&gt;/g, ">")
            .replace(/&quot;/g, '"')
            .replace(/&apos;/g, "'")
        );
      }
      const next = xml.match(/<NextContinuationToken>([^<]+)<\/NextContinuationToken>/);
      if (!next) break;
      token = next[1];
    }
  } catch {
    return keys;
  }
  return keys;
}

async function signedListUrl(
  base: { accountId: string; accessKeyId: string; secretAccessKey: string; bucket: string },
  extra: URLSearchParams
): Promise<string> {
  const { createHash, createHmac } = await import("node:crypto");
  const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
  const hmac = (key: Buffer | string, s: string) =>
    createHmac("sha256", key).update(s).digest();
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const date = amzDate.slice(0, 8);
  const host = `${base.accountId}.r2.cloudflarestorage.com`;
  const uri = `/${base.bucket}`;
  const scope = `${date}/auto/s3/aws4_request`;
  const params = new URLSearchParams(extra);
  params.set("X-Amz-Algorithm", "AWS4-HMAC-SHA256");
  params.set("X-Amz-Credential", `${base.accessKeyId}/${scope}`);
  params.set("X-Amz-Date", amzDate);
  params.set("X-Amz-Expires", "300");
  params.set("X-Amz-SignedHeaders", "host");
  params.sort();
  const canonical = ["GET", uri, params.toString(), `host:${host}\n`, "host", "UNSIGNED-PAYLOAD"].join("\n");
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const kDate = hmac(`AWS4${base.secretAccessKey}`, date);
  const kRegion = hmac(kDate, "auto");
  const kService = hmac(kRegion, "s3");
  const kSigning = hmac(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(toSign).digest("hex");
  return `https://${host}${uri}?${params.toString()}&X-Amz-Signature=${signature}`;
}

export async function storeGetJson<T>(key: string): Promise<T | null> {
  const text = await storeGetText(key);
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

export async function storePutJson(key: string, value: unknown): Promise<boolean> {
  return storePutText(key, JSON.stringify(value));
}

export async function storeListJson<T>(prefix: string): Promise<T[]> {
  const keys = (await storeList(prefix)).filter((k) => k.endsWith(".json"));
  const rows: (T | null)[] = await Promise.all(keys.map((k) => storeGetJson<T>(k)));
  return rows.filter((r): r is T => r !== null);
}
