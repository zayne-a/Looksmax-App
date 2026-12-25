import { cloudflareReadiness } from "@/lib/cloudflare-edge";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin, type AdminClient } from "@/lib/admin-api";
import { THEME_PRESETS, resolveThemeConfig, themeById } from "@/lib/themes";
import { adminHostEnforced, allowedAdminHosts } from "@/lib/admin-host";
import {
  resolveEngineConfig,
  DEFAULT_ENGINE_CONFIG,
  type EngineConfig,
  type EngineId,
} from "@/lib/scoring-engine";
import {
  cfCreateDnsRecord, cfListDnsRecords, normaliseSlug,
  normaliseSubdomainLabel, validDnsTarget, validTargetUrl,
  type SubdomainPlan,
} from "@/lib/site-content";
import {
  LINKS_KEY, PAGES_KEY, SUBDOMAINS_KEY, readSiteContent, writeKey,
} from "@/lib/site-content-store";

/**
 * /api/admin/control — MewMax control centre data + simple controls
 * (2026-12-25). Bearer → requireAdmin (is_admin) exactly like every
 * other admin route; non-admins get 404. Every number is a live
 * Supabase count/row or a live HTTP/DNS check. Missing tables or
 * unconnected integrations return null + a named source state, never
 * invented figures. No secret values ever leave this route: env
 * readiness is boolean/count only.
 */

function forbidden() {
  return NextResponse.json({ error: "Not found" }, { status: 404 });
}

import { SITE_URL as SITE, SITE_HOST } from "@/lib/site-url";

async function count(
  admin: AdminClient,
  table: string,
  build?: (q: ReturnType<AdminClient["from"]>) => unknown
): Promise<number | null> {
  try {
    const head = { count: "exact", head: true } as const;
    let q: unknown = admin.from(table).select("id", head);
    if (build) q = build(admin.from(table));
    const { count: n, error } = (await q) as {
      count: number | null;
      error: unknown;
    };
    return error ? null : (n ?? 0);
  } catch {
    return null;
  }
}

function dayKey(iso: string): string {
  return iso.slice(0, 10);
}

function series30(rows: { created_at: string }[] | null) {
  const days: { date: string; count: number }[] = [];
  const map = new Map<string, number>();
  for (const r of rows ?? []) {
    if (typeof r.created_at === "string")
      map.set(dayKey(r.created_at), (map.get(dayKey(r.created_at)) ?? 0) + 1);
  }
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    days.push({ date: d, count: map.get(d) ?? 0 });
  }
  return days;
}

async function timedFetch(url: string, method = "GET") {
  const started = Date.now();
  try {
    const res = await fetch(url, {
      method,
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
      headers: { "user-agent": "MewMaxAdminHealth/1.0" },
    });
    return { url, status: res.status, ms: Date.now() - started, ok: res.status < 400 };
  } catch {
    return { url, status: null as number | null, ms: Date.now() - started, ok: false };
  }
}

async function dnsCheck(name: string) {
  try {
    const res = await fetch(
      `https://dns.google/resolve?name=${encodeURIComponent(name)}&type=NS`,
      { signal: AbortSignal.timeout(5000) }
    );
    const json = (await res.json()) as { Status?: number; Answer?: unknown[] };
    return {
      name,
      registered: json.Status === 0,
      nameservers: Array.isArray(json.Answer) ? json.Answer.length : 0,
    };
  } catch {
    return { name, registered: null as boolean | null, nameservers: null as number | null };
  }
}

const LINK_TARGETS: { label: string; group: string; url: string }[] = [
  { label: "Website home", group: "Public", url: `${SITE}/` },
  { label: "Learn PSL", group: "Public", url: `${SITE}/learn` },
  { label: "Guides", group: "Public", url: `${SITE}/guides` },
  { label: "Toolbox", group: "Public", url: `${SITE}/toolbox` },
  { label: "Pricing", group: "Public", url: `${SITE}/pricing` },
  { label: "How the scan works", group: "Public", url: `${SITE}/how-the-scan-works` },
  { label: "Vault", group: "Public", url: `${SITE}/vault` },
  { label: "Creator portal", group: "Public", url: `${SITE}/creator` },
  { label: "Admin login", group: "Admin", url: `${SITE}/kv2` },
  { label: "Admin control centre", group: "Admin", url: `${SITE}/admin` },
  { label: "Admin users", group: "Admin", url: `${SITE}/admin/users` },
  { label: "Admin settings", group: "Admin", url: `${SITE}/admin/settings` },
];

export async function GET(req: Request) {
  const auth = await requireAdmin(req);
  if (!auth) return forbidden();
  const admin = auth.admin;
  const since30 = new Date(Date.now() - 30 * 86400000).toISOString();
  const since7 = new Date(Date.now() - 7 * 86400000).toISOString();
  const head = { count: "exact", head: true } as const;

  const [
    totalUsers, proUsers, adminUsers, totalScans, signups7d, scans7d,
    pendingVerifications, pendingSubmissions, forumPosts, coupons,
  ] = await Promise.all([
    count(admin, "profiles"),
    count(admin, "profiles", (t) => t.select("id", head).eq("is_premium", true)),
    count(admin, "profiles", (t) => t.select("id", head).eq("is_admin", true)),
    count(admin, "scans"),
    count(admin, "profiles", (t) => t.select("id", head).gte("created_at", since7)),
    count(admin, "scans", (t) => t.select("id", head).gte("created_at", since7)),
    count(admin, "verification_requests", (t) => t.select("id", head).eq("status", "pending")),
    count(admin, "video_submissions", (t) => t.select("id", head).eq("status", "pending")),
    count(admin, "forum_posts"),
    count(admin, "coupons"),
  ]);

  const [profileRows, scanRows, recentUsers, settingsRows, jobRows] =
    await Promise.all([
      admin.from("profiles").select("created_at").gte("created_at", since30).limit(5000),
      admin.from("scans").select("created_at, overall_score, measurements")
        .gte("created_at", since30).order("created_at", { ascending: false }).limit(1000),
      admin.from("profiles").select("id, email, created_at, is_premium, is_admin")
        .order("created_at", { ascending: false }).limit(12),
      admin.from("app_settings").select("key, value, updated_at, updated_by"),
      admin.from("scan_jobs").select("status, error_code, attempts, created_at, result")
        .order("created_at", { ascending: false }).limit(500),
    ]);

  // Engine mix + score average from stored scan provenance.
  const engineMix: Record<string, number> = {};
  let scoreSum = 0, scoreN = 0;
  for (const row of scanRows.data ?? []) {
    const m = row.measurements as Record<string, unknown> | null;
    const ai = (m?.aiScores ?? null) as Record<string, unknown> | null;
    const eng = (ai?.engine ?? null) as Record<string, unknown> | null;
    const id = typeof eng?.engineExecuted === "string" ? eng.engineExecuted : "unknown / pre-provenance";
    engineMix[id] = (engineMix[id] ?? 0) + 1;
    if (typeof row.overall_score === "number") { scoreSum += row.overall_score; scoreN++; }
  }

  // Scan job health (null source state until migration is applied).
  let jobs: {
    total: number; byStatus: Record<string, number>;
    failures: Record<string, number>; avgAttempts: number | null;
  } | null = null;
  if (!jobRows.error && jobRows.data) {
    const byStatus: Record<string, number> = {};
    const failures: Record<string, number> = {};
    let attSum = 0, attN = 0;
    for (const j of jobRows.data) {
      byStatus[String(j.status)] = (byStatus[String(j.status)] ?? 0) + 1;
      if (j.error_code) failures[String(j.error_code)] = (failures[String(j.error_code)] ?? 0) + 1;
      if (typeof j.attempts === "number") { attSum += j.attempts; attN++; }
    }
    jobs = {
      total: jobRows.data.length, byStatus, failures,
      avgAttempts: attN ? Math.round((attSum / attN) * 100) / 100 : null,
    };
  }

  const settingsMap: Record<string, unknown> = {};
  const settingsMeta: Record<string, { updated_at: string; updated_by: string | null }> = {};
  for (const r of settingsRows.data ?? []) {
    settingsMap[r.key as string] = r.value;
    settingsMeta[r.key as string] = {
      updated_at: r.updated_at as string,
      updated_by: (r.updated_by as string | null) ?? null,
    };
  }
  const engineConfig: EngineConfig = settingsMap.scoring_engine
    ? resolveEngineConfig(settingsMap.scoring_engine)
    : DEFAULT_ENGINE_CONFIG;

  const [links, dnsCurrent, dnsAi, dnsApp] = await Promise.all([
    Promise.all(LINK_TARGETS.map(async (l) => ({ ...l, ...(await timedFetch(l.url)) }))),
    dnsCheck(SITE_HOST),
    dnsCheck("mewmax.xyz"),
    dnsCheck("mewmax.app"),
  ]);

  const poolCount = (process.env.GEMINI_API_KEYS ?? "")
    .split(",").map((s) => s.trim()).filter(Boolean).length;

  const [siteContent, cfDns] = await Promise.all([
    readSiteContent(admin),
    cfListDnsRecords(SITE_HOST),
  ]);

  return NextResponse.json({
    generatedAt: new Date().toISOString(),
    counts: {
      totalUsers, proUsers, adminUsers, totalScans, signups7d, scans7d,
      pendingVerifications, pendingSubmissions, forumPosts, coupons,
      avgScore30d: scoreN ? Math.round((scoreSum / scoreN) * 100) / 100 : null,
      proSharePct:
        totalUsers && proUsers !== null
          ? Math.round((proUsers / totalUsers) * 1000) / 10
          : null,
      scansPerUser:
        totalUsers && totalScans !== null
          ? Math.round((totalScans / totalUsers) * 100) / 100
          : null,
    },
    series: {
      signups: series30(profileRows.error ? null : profileRows.data),
      scans: series30(scanRows.error ? null : scanRows.data),
    },
    engineMix,
    jobs,
    jobsSource: jobs ? "scan_jobs table" : "scan_jobs migration not applied yet",
    recentUsers: recentUsers.error ? [] : recentUsers.data,
    engineConfig,
    theme: {
      active: resolveThemeConfig(settingsMap.site_theme ?? null),
      presets: THEME_PRESETS.map((t) => ({
        id: t.id, name: t.name, mood: t.mood,
        swatches: [t.vars["--color-ink"], t.vars["--color-ink-3"], t.vars["--color-gold"], t.vars["--color-bone"]],
      })),
    },
    settings: {
      maintenance: settingsMap.maintenance ?? null,
      announcement: settingsMap.announcement ?? null,
      features: settingsMap.features ?? null,
      trialDays: settingsMap.trial_days ?? null,
      meta: settingsMeta,
    },
    readiness: {
      paidKeyConfigured: Boolean(process.env.SCORE_GEMINI_API_KEY?.trim()),
      geminiPoolKeys: poolCount,
      supabaseService: Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY),
      cloudflareConfigured: Boolean(
        process.env.CLOUDFLARE_API_TOKEN || process.env.CF_API_TOKEN
      ),
      cloudflare: cloudflareReadiness(),
      engineForceEnv: process.env.SCORE_ENGINE_FORCE ?? null,
      adminHostEnforced: adminHostEnforced(),
      adminHosts: allowedAdminHosts(),
    },
    domains: [
      { host: SITE_HOST, role: "Live website + API", state: "live", dns: dnsCurrent, ssl: "Vercel managed" },
      { host: "mewmax.xyz", role: "Live launch domain, Hostinger registrar, Cloudflare DNS, Vercel origin", state: "live", dns: dnsAi, ssl: "live" },
      { host: "mewmax.app", role: "Future spare domain", state: "not connected", dns: dnsApp, ssl: "after DNS" },
      { host: "app.mewmax.xyz", role: "Planned app/API subdomain", state: "planned", dns: null, ssl: "after DNS" },
      { host: "ad.mewmax.xyz", role: "Admin login /kv2 only here, main host /kv2 404, Cloudflare Access later", state: adminHostEnforced() ? "live, enforced" : "transition", dns: null, ssl: "live" },
    ],
    links,
    siteContent,
    cloudflareDns: cfDns.ok
      ? { state: "connected", detail: "Live DNS records from Cloudflare.", records: cfDns.data }
      : { state: cfDns.state, detail: cfDns.detail, records: [] },
  });
}

const ENGINE_IDS: EngineId[] = [
  "hybrid-v6", "automated-v1", "ai-gemini-full", "ai-paid-provider",
];
const WARM_PATHS = ["/", "/learn", "/guides", "/toolbox", "/pricing", "/vault", "/how-the-scan-works"];

export async function POST(req: Request) {
  const auth = await requireAdmin(req);
  if (!auth) return forbidden();
  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const action = body.action;

  if (action === "setEngine" || action === "rollbackHybrid") {
    const { data: currentRow } = await auth.admin
      .from("app_settings").select("value").eq("key", "scoring_engine").maybeSingle();
    const current = currentRow?.value
      ? resolveEngineConfig(currentRow.value)
      : DEFAULT_ENGINE_CONFIG;
    let next: EngineConfig;
    if (action === "rollbackHybrid") {
      next = { ...current, version: current.version + 1, defaultEngine: "hybrid-v6", rolloutEngine: null, rolloutPercent: 0 };
    } else {
      const def = body.defaultEngine;
      const roll = body.rolloutEngine;
      const shadow = body.shadowEngine;
      if (typeof def !== "string" || !(ENGINE_IDS as string[]).includes(def))
        return NextResponse.json({ error: "Unknown default engine" }, { status: 400 });
      next = resolveEngineConfig({
        ...current,
        version: current.version + 1,
        defaultEngine: def,
        rolloutEngine:
          typeof roll === "string" && (ENGINE_IDS as string[]).includes(roll) ? roll : null,
        rolloutPercent:
          typeof body.rolloutPercent === "number" ? body.rolloutPercent : 0,
        shadowEngine:
          typeof shadow === "string" && (ENGINE_IDS as string[]).includes(shadow) ? shadow : null,
        automatedApproved: body.automatedApproved === true,
      });
    }
    const { data: caller } = await auth.admin
      .from("profiles").select("email").eq("id", auth.userId).single();
    const { error } = await auth.admin.from("app_settings").upsert(
      {
        key: "scoring_engine", value: next,
        updated_at: new Date().toISOString(),
        updated_by: typeof caller?.email === "string" ? caller.email : "admin",
      },
      { onConflict: "key" }
    );
    if (error)
      return NextResponse.json({ error: "Could not save engine switch" }, { status: 500 });
    return NextResponse.json({ ok: true, engineConfig: next });
  }

  if (action === "setTheme") {
    const preset = themeById(body.preset);
    if (body.preset !== undefined && body.preset !== preset.id)
      return NextResponse.json({ error: "Unknown theme preset" }, { status: 400 });
    const { data: currentRow } = await auth.admin
      .from("app_settings").select("value").eq("key", "site_theme").maybeSingle();
    const current = resolveThemeConfig(currentRow?.value ?? null);
    const next = {
      preset: typeof body.preset === "string" ? preset.id : current.preset,
      version: current.version + 1,
      primary: body.primary === "light" || body.primary === "dark" ? body.primary : current.primary,
      toggleEnabled: typeof body.toggleEnabled === "boolean" ? body.toggleEnabled : current.toggleEnabled,
    };
    const { data: caller } = await auth.admin
      .from("profiles").select("email").eq("id", auth.userId).single();
    const { error } = await auth.admin.from("app_settings").upsert(
      { key: "site_theme", value: next, updated_at: new Date().toISOString(),
        updated_by: typeof caller?.email === "string" ? caller.email : "admin" },
      { onConflict: "key" }
    );
    if (error)
      return NextResponse.json({ error: "Could not save theme" }, { status: 500 });
    return NextResponse.json({ ok: true, theme: next });
  }

  if (action === "warmPages") {
    for (const p of WARM_PATHS) {
      try { revalidatePath(p); } catch { /* warming below still runs */ }
    }
    const results = await Promise.all(
      WARM_PATHS.map(async (p) => ({ path: p, ...(await timedFetch(`${SITE}${p}`)) }))
    );
    return NextResponse.json({ ok: true, warmed: results });
  }

  /* ---- Custom pages, short links, subdomains (2026-12-25) ---- */
  const siteActions = [
    "savePage", "deletePage", "saveLink", "deleteLink",
    "createSubdomain", "deleteSubdomainPlan",
  ];
  if (siteActions.includes(String(action))) {
    const { data: caller } = await auth.admin
      .from("profiles").select("email").eq("id", auth.userId).single();
    const updatedBy = typeof caller?.email === "string" ? caller.email : "admin";
    const now = new Date().toISOString();
    const content = await readSiteContent(auth.admin);
    const bad = (error: string) => NextResponse.json({ error }, { status: 400 });

    if (action === "savePage" || action === "deletePage") {
      const slug = normaliseSlug(body.slug);
      if (!slug) return bad("Slug is invalid or reserved for an existing route.");
      if (action === "deletePage") {
        const next = content.pages.filter((p) => p.slug !== slug);
        if (!(await writeKey(auth.admin, PAGES_KEY, next, updatedBy)))
          return NextResponse.json({ error: "Could not delete page" }, { status: 500 });
        try { revalidatePath(`/${slug}`); } catch { /* cache TTL covers it */ }
        return NextResponse.json({ ok: true, siteContent: { ...content, pages: next } });
      }
      const title = typeof body.title === "string" ? body.title.trim().slice(0, 140) : "";
      const pageBody = typeof body.body === "string" ? body.body.slice(0, 20000) : "";
      if (!title) return bad("Page title is required.");
      if (content.links.some((l) => l.slug === slug))
        return bad(`/${slug} is already a short link. Delete the link first.`);
      const page = {
        slug, title, body: pageBody,
        published: body.published === true, updatedAt: now,
      };
      const next = [...content.pages.filter((p) => p.slug !== slug), page]
        .sort((a, b) => a.slug.localeCompare(b.slug));
      if (!(await writeKey(auth.admin, PAGES_KEY, next, updatedBy)))
        return NextResponse.json({ error: "Could not save page" }, { status: 500 });
      try { revalidatePath(`/${slug}`); } catch { /* cache TTL covers it */ }
      return NextResponse.json({
        ok: true, page, url: `${SITE}/${slug}`,
        siteContent: { ...content, pages: next },
      });
    }

    if (action === "saveLink" || action === "deleteLink") {
      const slug = normaliseSlug(body.slug);
      if (!slug) return bad("Slug is invalid or reserved for an existing route.");
      if (action === "deleteLink") {
        const next = content.links.filter((l) => l.slug !== slug);
        if (!(await writeKey(auth.admin, LINKS_KEY, next, updatedBy)))
          return NextResponse.json({ error: "Could not delete link" }, { status: 500 });
        return NextResponse.json({ ok: true, siteContent: { ...content, links: next } });
      }
      const target = validTargetUrl(body.target);
      if (!target) return bad("Target must be an https URL or a /path on this site.");
      if (content.pages.some((p) => p.slug === slug))
        return bad(`/${slug} is already a custom page. Delete the page first.`);
      const existing = content.links.find((l) => l.slug === slug);
      const link = {
        slug, target,
        label: typeof body.label === "string" ? body.label.trim().slice(0, 80) : "",
        enabled: body.enabled !== false,
        clicks: existing?.clicks ?? 0,
        updatedAt: now,
      };
      const next = [...content.links.filter((l) => l.slug !== slug), link]
        .sort((a, b) => a.slug.localeCompare(b.slug));
      if (!(await writeKey(auth.admin, LINKS_KEY, next, updatedBy)))
        return NextResponse.json({ error: "Could not save link" }, { status: 500 });
      return NextResponse.json({
        ok: true, link, url: `${SITE}/${slug}`, goUrl: `${SITE}/go/${slug}`,
        siteContent: { ...content, links: next },
      });
    }

    if (action === "deleteSubdomainPlan") {
      const label = normaliseSubdomainLabel(body.label);
      if (!label) return bad("Invalid subdomain label.");
      const next = content.subdomains.filter((s) => s.label !== label);
      if (!(await writeKey(auth.admin, SUBDOMAINS_KEY, next, updatedBy)))
        return NextResponse.json({ error: "Could not delete subdomain plan" }, { status: 500 });
      return NextResponse.json({ ok: true, siteContent: { ...content, subdomains: next } });
    }

    // createSubdomain: real Cloudflare DNS record when the token
    // allows it, honest planned/failed state when it does not.
    const label = normaliseSubdomainLabel(body.label);
    if (!label) return bad("Label is invalid or reserved (www/ad/admin are protected).");
    const type: "A" | "CNAME" = body.type === "A" ? "A" : "CNAME";
    const target = validDnsTarget(type, body.target);
    if (!target) return bad(type === "A" ? "Target must be an IPv4 address." : "Target must be a hostname.");
    const host = `${label}.${SITE_HOST}`;
    const record = { type, name: host, content: target, proxied: body.proxied === true };
    const created = await cfCreateDnsRecord(SITE_HOST, record);
    const plan: SubdomainPlan = {
      label, host, type, target, proxied: record.proxied,
      purpose: typeof body.purpose === "string" ? body.purpose.trim().slice(0, 120) : "",
      state: created.ok ? "live" : created.state === "api-error" ? "failed" : "planned",
      detail: created.ok
        ? "DNS record created in Cloudflare. Add the host in Vercel domains too if it must serve this site."
        : `${created.detail} Record preview saved as planned, nothing was created.`,
      updatedAt: now,
    };
    const next = [...content.subdomains.filter((s) => s.label !== label), plan]
      .sort((a, b) => a.label.localeCompare(b.label));
    if (!(await writeKey(auth.admin, SUBDOMAINS_KEY, next, updatedBy)))
      return NextResponse.json({ error: "Could not save subdomain plan" }, { status: 500 });
    return NextResponse.json({
      ok: true, subdomain: plan, recordPreview: record,
      cloudflare: created.ok
        ? { state: "created", record: created.data }
        : { state: created.state, detail: created.detail },
      siteContent: { ...content, subdomains: next },
    });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
