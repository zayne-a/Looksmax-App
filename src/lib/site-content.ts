/**
 * Admin-managed site content (2026-12-25): custom pages, short
 * links and subdomain plans, stored as JSON arrays in app_settings
 * (keys custom_pages / short_links / subdomain_plans) so no
 * migration is needed. Pure validation + shaping lives here so it
 * is unit-testable; storage and Cloudflare calls live in the admin
 * API route. Nothing here fakes success: a subdomain is only
 * "live" when Cloudflare confirms the DNS record exists.
 */

export interface CustomPage {
  slug: string;
  title: string;
  body: string;
  published: boolean;
  updatedAt: string;
}

export interface ShortLink {
  slug: string;
  target: string;
  label: string;
  enabled: boolean;
  clicks: number;
  updatedAt: string;
}

export interface SubdomainPlan {
  label: string;
  host: string;
  type: "CNAME" | "A";
  target: string;
  proxied: boolean;
  purpose: string;
  state: "live" | "planned" | "failed";
  detail: string;
  updatedAt: string;
}

/** Top-level routes that already exist (src/app + aliases). A custom
 *  page or short link may never shadow one of these. */
export const RESERVED_SLUGS = new Set([
  "about", "admin", "api", "app", "calculators", "coach", "contact",
  "cookies", "creator", "dashboard", "go", "guides", "how-the-scan-works",
  "kv2", "learn", "login", "paywall", "plan", "portal", "pricing",
  "privacy", "quiz", "reset-password", "scan", "signup", "start",
  "terms", "toolbox", "vault", "why-ascend", "why-us", "worth-it",
  "favicon.ico", "icon.png", "apple-icon.png", "manifest.webmanifest",
  "robots.txt", "sitemap.xml", "opengraph-image.png", "twitter-image.png",
  "_next", "www", "ad", "api.mewmax.xyz",
]);

const SLUG_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export function normaliseSlug(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const slug = raw.trim().toLowerCase().replace(/^\/+|\/+$/g, "");
  if (!SLUG_RE.test(slug)) return null;
  if (RESERVED_SLUGS.has(slug)) return null;
  return slug;
}

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.trim().toLowerCase());
}

export function validTargetUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (value.startsWith("/") && !value.startsWith("//")) return value;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

function asArray<T>(value: unknown): T[] {
  return Array.isArray(value) ? (value as T[]) : [];
}

export function parsePages(value: unknown): CustomPage[] {
  return asArray<Record<string, unknown>>(value)
    .filter((p) => typeof p?.slug === "string" && typeof p?.title === "string")
    .map((p) => ({
      slug: String(p.slug),
      title: String(p.title),
      body: typeof p.body === "string" ? p.body : "",
      published: p.published === true,
      updatedAt: typeof p.updatedAt === "string" ? p.updatedAt : "",
    }));
}

export function parseLinks(value: unknown): ShortLink[] {
  return asArray<Record<string, unknown>>(value)
    .filter((l) => typeof l?.slug === "string" && typeof l?.target === "string")
    .map((l) => ({
      slug: String(l.slug),
      target: String(l.target),
      label: typeof l.label === "string" ? l.label : "",
      enabled: l.enabled !== false,
      clicks: typeof l.clicks === "number" && l.clicks >= 0 ? Math.floor(l.clicks) : 0,
      updatedAt: typeof l.updatedAt === "string" ? l.updatedAt : "",
    }));
}

export function parseSubdomains(value: unknown): SubdomainPlan[] {
  return asArray<Record<string, unknown>>(value)
    .filter((s) => typeof s?.label === "string" && typeof s?.host === "string")
    .map((s) => ({
      label: String(s.label),
      host: String(s.host),
      type: s.type === "A" ? "A" : "CNAME",
      target: typeof s.target === "string" ? s.target : "",
      proxied: s.proxied === true,
      purpose: typeof s.purpose === "string" ? s.purpose : "",
      state: s.state === "live" ? "live" : s.state === "failed" ? "failed" : "planned",
      detail: typeof s.detail === "string" ? s.detail : "",
      updatedAt: typeof s.updatedAt === "string" ? s.updatedAt : "",
    }));
}

const LABEL_RE = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;
export const RESERVED_LABELS = new Set(["www", "ad", "kv2", "admin", "mail", "ftp", "ns1", "ns2"]);

export function normaliseSubdomainLabel(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const label = raw.trim().toLowerCase().replace(/\.mewmax\.xyz$/, "");
  if (!LABEL_RE.test(label)) return null;
  if (RESERVED_LABELS.has(label)) return null;
  return label;
}

export function validDnsTarget(type: "CNAME" | "A", raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim().toLowerCase().replace(/\.$/, "");
  if (type === "A") {
    const parts = value.split(".");
    if (parts.length !== 4) return null;
    if (!parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)) return null;
    return value;
  }
  if (!/^(?=.{1,253}$)([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/.test(value)) return null;
  return value;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

/** Render a custom page body: plain text paragraphs, blank line
 *  splits paragraphs, single newline becomes <br>. No raw HTML
 *  from admin input ever reaches the page unescaped. */
export function renderPageHtml(page: CustomPage, siteUrl: string): string {
  const paragraphs = page.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("\n");
  const title = escapeHtml(page.title);
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title} · MewMax</title>
<meta name="description" content="${escapeHtml(page.body.slice(0, 155))}">
<link rel="canonical" href="${siteUrl}/${page.slug}">
<style>
body{margin:0;background:#0a0f0d;color:#e8f2ec;font-family:Inter,system-ui,sans-serif}
main{max-width:760px;margin:0 auto;padding:64px 20px 90px}
a.brand{color:#2dd4bf;font-weight:900;text-decoration:none;letter-spacing:.08em}
h1{font-size:42px;line-height:1.08;margin:26px 0 18px}
p{color:#b9c8bf;font-size:18px;line-height:1.75}
footer{margin-top:56px;border-top:1px solid #22302a;padding-top:18px}
footer a{color:#2dd4bf}
</style></head><body><main>
<a class="brand" href="/">MEWMAX</a>
<h1>${title}</h1>
${paragraphs}
<footer><a href="/">mewmax.xyz</a> · <a href="/learn">Learn PSL</a> · <a href="/scan">Get your score</a></footer>
</main></body></html>`;
}

/* ---------------- Cloudflare DNS (honest states) ---------------- */

export interface CfDnsRecord {
  id: string; type: string; name: string; content: string; proxied: boolean;
}

export type CfResult<T> =
  | { ok: true; data: T }
  | { ok: false; state: "no-token" | "no-zone" | "no-permission" | "api-error"; detail: string };

function cfToken(env: NodeJS.ProcessEnv): string | null {
  return env.CLOUDFLARE_API_TOKEN?.trim() || env.CF_API_TOKEN?.trim() || null;
}

async function cfFetch(
  path: string,
  env: NodeJS.ProcessEnv,
  init?: RequestInit,
  fetchImpl: typeof fetch = fetch
): Promise<CfResult<unknown>> {
  const token = cfToken(env);
  if (!token) return { ok: false, state: "no-token", detail: "No Cloudflare API token in server env." };
  try {
    const res = await fetchImpl(`https://api.cloudflare.com/client/v4${path}`, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      signal: AbortSignal.timeout(8000),
    });
    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean; result?: unknown;
      errors?: { code?: number; message?: string }[];
    };
    if (res.ok && json.success) return { ok: true, data: json.result };
    const message = json.errors?.[0]?.message ?? `Cloudflare API ${res.status}`;
    const state = res.status === 401 || res.status === 403 ? "no-permission" : "api-error";
    return { ok: false, state, detail: message };
  } catch {
    return { ok: false, state: "api-error", detail: "Cloudflare API unreachable." };
  }
}

export async function cfZoneId(
  zoneName: string,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<CfResult<string>> {
  if (env.CLOUDFLARE_ZONE_ID?.trim()) return { ok: true, data: env.CLOUDFLARE_ZONE_ID.trim() };
  const res = await cfFetch(`/zones?name=${encodeURIComponent(zoneName)}`, env, undefined, fetchImpl);
  if (!res.ok) return res;
  const zones = res.data as { id: string; name: string }[];
  const zone = Array.isArray(zones) ? zones.find((z) => z.name === zoneName) : undefined;
  if (!zone) return { ok: false, state: "no-zone", detail: `Token cannot see zone ${zoneName}.` };
  return { ok: true, data: zone.id };
}

export async function cfListDnsRecords(
  zoneName: string,
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<CfResult<CfDnsRecord[]>> {
  const zone = await cfZoneId(zoneName, env, fetchImpl);
  if (!zone.ok) return zone;
  const res = await cfFetch(
    `/zones/${zone.data}/dns_records?per_page=100`, env, undefined, fetchImpl
  );
  if (!res.ok) return res;
  const rows = res.data as Record<string, unknown>[];
  return {
    ok: true,
    data: (Array.isArray(rows) ? rows : []).map((r) => ({
      id: String(r.id), type: String(r.type), name: String(r.name),
      content: String(r.content), proxied: r.proxied === true,
    })),
  };
}

export async function cfCreateDnsRecord(
  zoneName: string,
  record: { type: "CNAME" | "A"; name: string; content: string; proxied: boolean },
  env: NodeJS.ProcessEnv = process.env,
  fetchImpl: typeof fetch = fetch
): Promise<CfResult<CfDnsRecord>> {
  const zone = await cfZoneId(zoneName, env, fetchImpl);
  if (!zone.ok) return zone;
  const res = await cfFetch(`/zones/${zone.data}/dns_records`, env, {
    method: "POST",
    body: JSON.stringify({ ...record, ttl: 300, comment: "Created from MewMax admin" }),
  }, fetchImpl);
  if (!res.ok) return res;
  const r = res.data as Record<string, unknown>;
  return {
    ok: true,
    data: {
      id: String(r.id), type: String(r.type), name: String(r.name),
      content: String(r.content), proxied: r.proxied === true,
    },
  };
}
