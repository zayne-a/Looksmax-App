"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import AdminGate from "@/components/admin/AdminGate";
import { SITE_URL } from "@/lib/site-url";

/**
 * /admin — MewMax control centre (2026-12-25). Cloudflare-style
 * management surface behind AdminGate (non-admins see 404, exactly
 * as before). Data: /api/admin/control, real Supabase counts and
 * live health checks only, honest empty states. Own dense dark
 * design, deliberately not the website editorial theme.
 */

type Tab = "overview" | "analytics" | "users" | "pages" | "domains" | "links" | "architecture" | "themes" | "controls";

interface Control {
  generatedAt: string;
  counts: Record<string, number | null>;
  series: { signups: { date: string; count: number }[]; scans: { date: string; count: number }[] };
  engineMix: Record<string, number>;
  jobs: { total: number; byStatus: Record<string, number>; failures: Record<string, number>; avgAttempts: number | null } | null;
  jobsSource: string;
  recentUsers: { id: string; email: string | null; created_at: string; is_premium: boolean; is_admin: boolean }[];
  engineConfig: {
    version: number; defaultEngine: string; rolloutPercent: number;
    rolloutEngine: string | null; shadowEngine: string | null; automatedApproved: boolean;
  };
  settings: { maintenance: unknown; announcement: unknown; features: unknown; trialDays: unknown };
  readiness: { paidKeyConfigured: boolean; geminiPoolKeys: number; supabaseService: boolean; cloudflareConfigured: boolean; engineForceEnv: string | null; adminHostEnforced: boolean; adminHosts: string[] };
  domains: { host: string; role: string; state: string; ssl: string; dns: { registered: boolean | null; nameservers: number | null } | null }[];
  links: { label: string; group: string; url: string; status: number | null; ms: number; ok: boolean }[];
  theme: {
    active: { preset: string; previous?: string; version: number; primary?: "dark" | "light"; toggleEnabled?: boolean };
    presets: { id: string; name: string; mood: string; traits: string[] }[];
  };
  siteContent: {
    pages: { slug: string; title: string; body: string; published: boolean; updatedAt: string }[];
    links: { slug: string; target: string; label: string; enabled: boolean; clicks: number; updatedAt: string }[];
    subdomains: { label: string; host: string; type: string; target: string; proxied: boolean; purpose: string; state: string; detail: string; updatedAt: string }[];
  };
  cloudflareDns: {
    state: string; detail: string;
    records: { id: string; type: string; name: string; content: string; proxied: boolean }[];
  };
}

const C = {
  bg: "#07090d", panel: "#0e1219", panel2: "#121826", border: "#1f2735",
  text: "#f2f5f9", muted: "#93a1b3", mint: "#2dd4bf", gold: "#facc15",
  rose: "#fb7185", blue: "#60a5fa", violet: "#a78bfa", green: "#4ade80",
};
const panel: React.CSSProperties = {
  background: C.panel, border: `1px solid ${C.border}`, borderRadius: 16, padding: 18,
};
const label: React.CSSProperties = {
  color: C.muted, fontSize: 11, letterSpacing: "0.14em",
  textTransform: "uppercase", fontWeight: 700,
};
const input: React.CSSProperties = {
  display: "block", width: "100%", marginTop: 6, background: C.panel2,
  color: C.text, border: `1px solid ${C.border}`, borderRadius: 10,
  padding: 11, boxSizing: "border-box",
};
const primaryBtn: React.CSSProperties = {
  background: C.mint, color: "#04110e", border: 0, borderRadius: 999,
  padding: "10px 16px", fontWeight: 900, cursor: "pointer",
};
const ghostBtn: React.CSSProperties = {
  background: C.panel2, color: C.text, border: `1px solid ${C.border}`,
  borderRadius: 999, padding: "8px 13px", fontWeight: 800, cursor: "pointer",
};

const PAGES: { route: string; type: string; cache: string; access: string }[] = [
  ["/", "Marketing", "Static / cached", "Public"],
  ["/learn", "Learn index", "Static / cached", "Public"],
  ["/learn/[slug]", "Learn articles", "Static / cached", "Public"],
  ["/guides", "Guides index", "Static / cached", "Public"],
  ["/guides/[slug]", "Guide pages", "Static / cached", "Public"],
  ["/toolbox", "Calculators", "Static / cached", "Public"],
  ["/calculators", "Calculators", "Static / cached", "Public"],
  ["/pricing", "Pricing", "Static / cached", "Public"],
  ["/how-the-scan-works", "Explainer", "Static / cached", "Public"],
  ["/vault", "Vault index", "Static / cached", "Public"],
  ["/vault/[term]", "Vault terms", "Static / cached", "Public"],
  ["/vault/guides/[slug]", "Vault guides", "Static / cached", "Public"],
  ["/creator", "Creator landing", "Static / cached", "Public"],
  ["/creator/*", "Creator templates", "Static / cached", "Public"],
  ["/about · /contact · /privacy · /terms · /cookies", "Legal / info", "Static / cached", "Public"],
  ["/scan · /quiz · /paywall · /plan · /coach", "Web app flows", "Dynamic", "User"],
  ["/portal/*", "Creator portal", "Dynamic", "Discord auth"],
  ["/kv2", "Admin login", "Dynamic, noindex", "Admin only"],
  ["/admin/*", "Control centre", "Dynamic, never cached", "Admin only"],
  ["/api/*", "API routes", "Dynamic", "Auth checked"],
].map(([route, type, cache, access]) => ({ route, type, cache, access }));

const SECTIONS = [
  ["/admin/users", "Users & Pro", "Directory, Pro grants, admin promotion"],
  ["/admin/content", "Content", "Funnel media, clips, examples, animations"],
  ["/admin/portal", "Portal review", "Creator verifications and videos"],
  ["/admin/forum", "Forum", "Posts, comments, moderation"],
  ["/admin/settings", "App settings", "Maintenance, announcement, switches"],
  ["/admin/coupons", "Coupons", "Discount codes"],
  ["/admin/funnel", "Funnel media", "Classic funnel slots"],
  ["/admin/android", "Android preview", "Phone preview tooling"],
] as const;

function fmt(v: number | null | undefined) {
  return v === null || v === undefined ? "—" : v.toLocaleString("en-US");
}

function Bars({ data, color }: { data: { date: string; count: number }[]; color: string }) {
  const max = Math.max(1, ...data.map((d) => d.count));
  return (
    <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 110, marginTop: 14 }}>
      {data.map((d) => (
        <div key={d.date} title={`${d.date}: ${d.count}`}
          style={{ flex: 1, minWidth: 3, height: `${Math.max(3, (d.count / max) * 100)}%`,
            background: `linear-gradient(180deg, ${color}, ${color}55)`, borderRadius: "4px 4px 0 0" }} />
      ))}
    </div>
  );
}

function Stat({ title, value, color, note }: { title: string; value: string; color: string; note?: string }) {
  return (
    <div style={panel}>
      <div style={{ fontSize: 32, fontWeight: 900, color }}>{value}</div>
      <div style={{ ...label, marginTop: 4 }}>{title}</div>
      {note ? <div style={{ color: C.muted, fontSize: 12, marginTop: 6 }}>{note}</div> : null}
    </div>
  );
}

function Pill({ children, color = C.mint }: { children: React.ReactNode; color?: string }) {
  return (
    <span style={{ display: "inline-block", padding: "3px 10px", borderRadius: 999,
      background: `${color}22`, color, fontSize: 12, fontWeight: 700 }}>{children}</span>
  );
}

function ControlCentre({ token }: { token: string }) {
  const [tab, setTab] = useState<Tab>("overview");
  const [data, setData] = useState<Control | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pageQuery, setPageQuery] = useState("");
  const [previewTheme, setPreviewTheme] = useState<string | null>(null);
  const [previewDevice, setPreviewDevice] = useState<"desktop" | "phone">("desktop");
  const [engine, setEngine] = useState("ai-gemini-full");
  const [rollEngine, setRollEngine] = useState("");
  const [rollPct, setRollPct] = useState(0);
  const [shadow, setShadow] = useState("");
  const [autoApproved, setAutoApproved] = useState(false);
  const [pageForm, setPageForm] = useState({ slug: "", title: "", body: "", published: true });
  const [linkForm, setLinkForm] = useState({ slug: "", target: "", label: "", enabled: true });
  const [subForm, setSubForm] = useState({
    label: "", type: "CNAME", target: "ea8dce79193a4d84.vercel-dns-017.com",
    purpose: "", proxied: false,
  });

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/control", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(`Control API ${res.status}`);
      const json = (await res.json()) as Control;
      setData(json);
      setEngine(json.engineConfig.defaultEngine);
      setRollEngine(json.engineConfig.rolloutEngine ?? "");
      setRollPct(json.engineConfig.rolloutPercent);
      setShadow(json.engineConfig.shadowEngine ?? "");
      setAutoApproved(json.engineConfig.automatedApproved);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load control data");
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  const act = async (name: string, body: Record<string, unknown>) => {
    setBusy(name); setNotice(null);
    try {
      const res = await fetch("/api/admin/control", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error ?? `Failed ${res.status}`);
      setNotice(
        name === "warm"
          ? `Warmed ${(json.warmed ?? []).filter((w: { ok: boolean }) => w.ok).length}/${(json.warmed ?? []).length} public pages.`
          : json.subdomain
            ? `${json.subdomain.host}: ${json.subdomain.state}. ${json.subdomain.detail}`
            : json.url
              ? `Saved. Live at ${json.url}${json.goUrl ? ` and ${json.goUrl}` : ""}`
              : name === "engine" || name === "rollback"
                ? "Saved. New scans use the switch immediately."
                : "Saved."
      );
      await load();
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Action failed");
    } finally { setBusy(null); }
  };

  const tabs: [Tab, string][] = [
    ["overview", "Overview"], ["analytics", "Analytics"], ["users", "Users"],
    ["pages", "Pages"], ["domains", "Domains"], ["links", "Links"],
    ["architecture", "Architecture"], ["themes", "Themes"], ["controls", "Controls"],
  ];
  const counts = data?.counts ?? {};
  const engineTotal = useMemo(
    () => Object.values(data?.engineMix ?? {}).reduce((a, b) => a + b, 0),
    [data]
  );
  const pages = PAGES.filter((p) =>
    `${p.route} ${p.type} ${p.access}`.toLowerCase().includes(pageQuery.toLowerCase())
  );

  return (
    <div style={{ background: C.bg, color: C.text, minHeight: "100vh",
      fontFamily: "Inter, system-ui, sans-serif" }}>
      <div style={{ maxWidth: 1220, margin: "0 auto", padding: "26px 16px 70px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, ...label, color: C.mint }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={34} height={34} style={{ width: 34, height: 34, borderRadius: 9 }} />
          <span>MewMax · Admin · Control centre</span>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", gap: 16, flexWrap: "wrap", alignItems: "end" }}>
          <div>
            <h1 style={{ fontSize: 40, margin: "8px 0 4px", letterSpacing: -0.5 }}>Growth command</h1>
            <p style={{ color: C.muted, margin: 0, maxWidth: 720 }}>
              Users, scans, engines, domains, pages and links in one place.
              Real database numbers only. Empty means not connected yet, never invented.
            </p>
          </div>
          <button onClick={() => void load()}
            style={{ background: C.panel2, color: C.text, border: `1px solid ${C.border}`,
              borderRadius: 999, padding: "10px 18px", fontWeight: 800, cursor: "pointer" }}>
            Refresh live data
          </button>
        </div>

        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "22px 0" }}>
          {tabs.map(([id, title]) => (
            <button key={id} onClick={() => setTab(id)}
              style={{ borderRadius: 999, padding: "9px 16px", cursor: "pointer", fontWeight: 800,
                border: `1px solid ${tab === id ? C.mint : C.border}`,
                background: tab === id ? C.mint : C.panel,
                color: tab === id ? "#04110e" : C.text }}>
              {title}
            </button>
          ))}
        </div>

        {error ? <div style={{ ...panel, borderColor: C.rose, color: C.rose }}>{error}</div> : null}
        {notice ? <div style={{ ...panel, borderColor: C.mint, marginBottom: 14 }}>{notice}</div> : null}
        {!data && !error ? <div style={panel}>Loading live control data…</div> : null}

        {data && tab === "overview" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 12 }}>
              <Stat title="Total users" value={fmt(counts.totalUsers)} color={C.mint} note={`+${fmt(counts.signups7d)} in 7 days`} />
              <Stat title="Pro users" value={fmt(counts.proUsers)} color={C.gold} note={counts.proSharePct != null ? `${counts.proSharePct}% of users` : undefined} />
              <Stat title="Total scans" value={fmt(counts.totalScans)} color={C.blue} note={`${fmt(counts.scans7d)} in 7 days`} />
              <Stat title="Scans / user" value={counts.scansPerUser != null ? String(counts.scansPerUser) : "—"} color={C.violet} />
              <Stat title="Avg score · 30d" value={counts.avgScore30d != null ? String(counts.avgScore30d) : "—"} color={C.rose} note="Stored scans only" />
              <Stat title="Pending reviews" value={fmt((counts.pendingVerifications ?? 0) + (counts.pendingSubmissions ?? 0))} color={C.green} note="Verifications + videos" />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12, marginTop: 12 }}>
              <div style={panel}>
                <b>Signups · 30 days</b><Bars data={data.series.signups} color={C.mint} />
              </div>
              <div style={panel}>
                <b>Scans · 30 days</b><Bars data={data.series.scans} color={C.blue} />
              </div>
              <div style={panel}>
                <b>Live engine</b>
                <p style={{ fontSize: 24, fontWeight: 900, color: C.gold, margin: "10px 0 4px" }}>
                  {data.engineConfig.defaultEngine}
                </p>
                <p style={{ color: C.muted, fontSize: 13 }}>
                  Config v{data.engineConfig.version}
                  {data.engineConfig.rolloutEngine
                    ? ` · ${data.engineConfig.rolloutPercent}% rollout to ${data.engineConfig.rolloutEngine}`
                    : " · no rollout slice"}
                  {data.readiness.engineForceEnv ? ` · env force ${data.readiness.engineForceEnv}` : ""}
                </p>
                <Pill color={data.readiness.paidKeyConfigured ? C.green : C.gold}>
                  {data.readiness.paidKeyConfigured ? "Paid key configured" : "Free pool carrying scans"}
                </Pill>{" "}
                <Pill color={C.blue}>{data.readiness.geminiPoolKeys} pool keys</Pill>
              </div>
            </div>
            <h2 style={{ margin: "26px 0 12px" }}>Manage</h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))", gap: 12 }}>
              {SECTIONS.map(([href, title, text]) => (
                <Link key={href} href={href} style={{ textDecoration: "none" }}>
                  <div style={{ ...panel, height: "100%" }}>
                    <b style={{ color: C.text }}>{title} →</b>
                    <p style={{ color: C.muted, fontSize: 13 }}>{text}</p>
                  </div>
                </Link>
              ))}
            </div>
          </>
        )}

        {data && tab === "analytics" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(310px,1fr))", gap: 12 }}>
            <div style={panel}><b>Signups · 30 days</b><Bars data={data.series.signups} color={C.mint} /></div>
            <div style={panel}><b>Scans · 30 days</b><Bars data={data.series.scans} color={C.blue} /></div>
            <div style={panel}>
              <b>Engine mix · stored scans, 30 days</b>
              {engineTotal === 0 ? <p style={{ color: C.muted }}>No scans in window yet.</p> :
                Object.entries(data.engineMix).sort((a, b) => b[1] - a[1]).map(([id, n]) => (
                  <div key={id} style={{ marginTop: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                      <span>{id}</span><b>{n} · {Math.round((n / engineTotal) * 100)}%</b>
                    </div>
                    <div style={{ height: 8, background: C.panel2, borderRadius: 99, marginTop: 5 }}>
                      <div style={{ width: `${(n / engineTotal) * 100}%`, height: "100%",
                        background: C.violet, borderRadius: 99 }} />
                    </div>
                  </div>
                ))}
            </div>
            <div style={panel}>
              <b>Funnel, crude real counts</b>
              {[
                ["Users", counts.totalUsers, C.mint],
                ["Scans", counts.totalScans, C.blue],
                ["Pro users", counts.proUsers, C.gold],
              ].map(([t, v, color]) => (
                <div key={String(t)} style={{ display: "flex", justifyContent: "space-between",
                  padding: "12px 0", borderBottom: `1px solid ${C.border}` }}>
                  <span>{t}</span><b style={{ color: String(color) }}>{fmt(v as number | null)}</b>
                </div>
              ))}
              <p style={{ color: C.muted, fontSize: 12 }}>
                Event level funnel needs the analytics events table applied. Counts above are database truth, not session tracking.
              </p>
            </div>
            <div style={panel}>
              <b>Scan job health</b>
              {!data.jobs ? <p style={{ color: C.gold }}>{data.jobsSource}. Synchronous scans still run; failure codes live in server logs until then.</p> : (
                <>
                  <p style={{ color: C.muted, fontSize: 13 }}>
                    Last {data.jobs.total} jobs · avg attempts {data.jobs.avgAttempts ?? "—"}
                  </p>
                  {Object.entries(data.jobs.byStatus).map(([s, n]) => (
                    <p key={s}><Pill color={s === "failed" ? C.rose : C.green}>{s}: {n}</Pill></p>
                  ))}
                  {Object.entries(data.jobs.failures).map(([s, n]) => (
                    <p key={s} style={{ color: C.rose, fontSize: 13 }}>{s}: {n}</p>
                  ))}
                </>
              )}
            </div>
            <div style={panel}>
              <b>Community and commerce</b>
              <p>Forum posts <b style={{ color: C.blue }}>{fmt(counts.forumPosts)}</b></p>
              <p>Coupons <b style={{ color: C.gold }}>{fmt(counts.coupons)}</b></p>
              <p>Admins <b style={{ color: C.mint }}>{fmt(counts.adminUsers)}</b></p>
              <p style={{ color: C.muted, fontSize: 12 }}>Revenue appears here once store billing is wired. No fake money numbers.</p>
            </div>
          </div>
        )}

        {data && tab === "users" && (
          <div style={panel}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <b>Newest users</b>
              <Link href="/admin/users" style={{ color: C.mint, fontWeight: 800 }}>
                Full directory, Pro grants, admin promotion →
              </Link>
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12, fontSize: 13 }}>
                <thead><tr>{["Email", "Joined", "Plan", "Role"].map((h) =>
                  <th key={h} style={{ textAlign: "left", color: C.muted, padding: 10 }}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.recentUsers.map((u) => (
                    <tr key={u.id} style={{ borderTop: `1px solid ${C.border}` }}>
                      <td style={{ padding: 10 }}>{u.email ?? "anonymous device"}</td>
                      <td style={{ padding: 10, color: C.muted }}>{u.created_at.slice(0, 10)}</td>
                      <td style={{ padding: 10 }}><Pill color={u.is_premium ? C.gold : C.muted}>{u.is_premium ? "Pro" : "Free"}</Pill></td>
                      <td style={{ padding: 10 }}>{u.is_admin ? <Pill>Admin</Pill> : "User"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.recentUsers.length === 0 ? <p style={{ color: C.muted }}>No user rows returned.</p> : null}
          </div>
        )}

        {data && tab === "pages" && (
          <>
          <div style={{ ...panel, marginBottom: 12 }}>
            <b style={{ color: C.violet }}>Create custom page</b>
            <p style={{ color: C.muted, fontSize: 13 }}>
              Publishes at mewmax.xyz/&lt;slug&gt;. Reserved routes are blocked, so a custom
              page can never shadow Learn, Scan, Admin or any real page. Plain text body,
              blank line makes a new paragraph.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))", gap: 12 }}>
              <label><span style={label}>Slug</span>
                <input style={input} value={pageForm.slug} placeholder="launch"
                  onChange={(e) => setPageForm({ ...pageForm, slug: e.target.value })} /></label>
              <label><span style={label}>Title</span>
                <input style={input} value={pageForm.title} placeholder="MewMax launch"
                  onChange={(e) => setPageForm({ ...pageForm, title: e.target.value })} /></label>
            </div>
            <label style={{ display: "block", marginTop: 12 }}><span style={label}>Body</span>
              <textarea style={{ ...input, minHeight: 130 }} value={pageForm.body}
                onChange={(e) => setPageForm({ ...pageForm, body: e.target.value })} /></label>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 14, flexWrap: "wrap" }}>
              <label style={{ display: "flex", gap: 8, fontSize: 13 }}>
                <input type="checkbox" checked={pageForm.published}
                  onChange={(e) => setPageForm({ ...pageForm, published: e.target.checked })} />
                Published
              </label>
              <button disabled={busy !== null} style={primaryBtn}
                onClick={() => void act("savePage", { action: "savePage", ...pageForm })}>
                {busy === "savePage" ? "Saving…" : "Save page"}
              </button>
              {pageForm.slug ? <span style={{ color: C.muted, fontFamily: "monospace", fontSize: 12 }}>
                mewmax.xyz/{pageForm.slug.toLowerCase().replace(/^\/+|\/+$/g, "")}
              </span> : null}
            </div>
            {data.siteContent.pages.length ? (
              <div style={{ marginTop: 18 }}>
                {data.siteContent.pages.map((p) => (
                  <div key={p.slug} style={{ display: "flex", gap: 10, alignItems: "center",
                    flexWrap: "wrap", padding: "10px 0", borderTop: `1px solid ${C.border}` }}>
                    <b style={{ fontFamily: "monospace" }}>/{p.slug}</b>
                    <span>{p.title}</span>
                    <Pill color={p.published ? C.green : C.gold}>{p.published ? "published" : "draft"}</Pill>
                    <span style={{ flex: 1 }} />
                    <a href={`https://mewmax.xyz/${p.slug}`} target="_blank" rel="noreferrer" style={{ color: C.mint }}>Open</a>
                    <button style={ghostBtn} onClick={() => setPageForm(p)}>Edit</button>
                    <button style={{ ...ghostBtn, color: C.rose }} disabled={busy !== null}
                      onClick={() => void act("deletePage", { action: "deletePage", slug: p.slug })}>Delete</button>
                  </div>
                ))}
              </div>
            ) : <p style={{ color: C.muted, fontSize: 13 }}>No custom pages yet.</p>}
          </div>
          <div style={panel}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap" }}>
              <b>Page inventory</b>
              <input value={pageQuery} onChange={(e) => setPageQuery(e.target.value)}
                placeholder="Search pages…"
                style={{ background: C.panel2, color: C.text, border: `1px solid ${C.border}`,
                  borderRadius: 999, padding: "9px 14px", minWidth: 220 }} />
            </div>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12, fontSize: 13 }}>
                <thead><tr>{["Route", "Type", "Cache", "Access", ""].map((h, i) =>
                  <th key={i} style={{ textAlign: "left", color: C.muted, padding: 10 }}>{h}</th>)}</tr></thead>
                <tbody>
                  {pages.map((p) => (
                    <tr key={p.route} style={{ borderTop: `1px solid ${C.border}` }}>
                      <td style={{ padding: 10, fontFamily: "monospace" }}>{p.route}</td>
                      <td style={{ padding: 10 }}>{p.type}</td>
                      <td style={{ padding: 10 }}><Pill color={p.cache.includes("Static") ? C.green : C.gold}>{p.cache}</Pill></td>
                      <td style={{ padding: 10 }}>{p.access}</td>
                      <td style={{ padding: 10 }}>
                        {!p.route.includes("[") && !p.route.includes("*") && !p.route.includes("·") ? (
                          <a href={p.route} target="_blank" rel="noreferrer" style={{ color: C.mint }}>Open</a>
                        ) : null}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </>
        )}

        {data && tab === "domains" && (
          <>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12 }}>
              {data.domains.map((d) => (
                <div key={d.host} style={panel}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <b style={{ fontFamily: "monospace" }}>{d.host}</b>
                    <Pill color={d.state === "live" ? C.green : C.gold}>{d.state}</Pill>
                  </div>
                  <p style={{ color: C.muted, fontSize: 13 }}>{d.role}</p>
                  <p style={{ fontSize: 13 }}>
                    DNS: {d.dns
                      ? d.dns.registered === null ? "check failed"
                        : d.dns.registered ? `registered · ${d.dns.nameservers} nameservers` : "no NS records found"
                      : "not created yet"}
                    <br />SSL: {d.ssl}
                  </p>
                </div>
              ))}
            </div>
            <div style={{ ...panel, marginTop: 12 }}>
              <b>Cloudflare readiness</b>
              <p style={{ color: C.muted }}>
                {data.readiness.cloudflareConfigured
                  ? "Cloudflare API token is configured on the server."
                  : "No Cloudflare API token connected. DNS control stays manual until you add a custom domain and token. Nothing here fakes DNS edits."}
              </p>
              <p style={{ color: C.muted, fontSize: 13 }}>
                Live: mewmax.xyz on Cloudflare DNS, Vercel origin, ad.mewmax.xyz admin door enforced, main host /kv2 404s. Next: Cloudflare Access in front of ad host, R2 photo upload, Queue scan jobs.
                {data.readiness.adminHostEnforced
                  ? ` Enforced now for: ${data.readiness.adminHosts.join(", ") || "ad.* hosts"}.`
                  : " Transition state only if ADMIN_HOST_ENFORCEMENT=off emergency escape is set."}
              </p>
            </div>
            <div style={{ ...panel, marginTop: 12 }}>
              <b style={{ color: C.blue }}>Subdomain manager</b>
              <p style={{ color: C.muted, fontSize: 13 }}>
                Creates a real Cloudflare DNS record when the server token has zone DNS
                permission. If not, the exact record is saved as planned with the reason.
                Nothing here fakes a live subdomain. www and ad are protected.
              </p>
              <Pill color={data.cloudflareDns.state === "connected" ? C.green : C.gold}>
                Cloudflare DNS: {data.cloudflareDns.state}
              </Pill>
              <span style={{ color: C.muted, fontSize: 12, marginLeft: 10 }}>{data.cloudflareDns.detail}</span>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12, marginTop: 14 }}>
                <label><span style={label}>Subdomain</span>
                  <input style={input} value={subForm.label} placeholder="api"
                    onChange={(e) => setSubForm({ ...subForm, label: e.target.value })} /></label>
                <label><span style={label}>Record type</span>
                  <select style={input} value={subForm.type}
                    onChange={(e) => setSubForm({ ...subForm, type: e.target.value })}>
                    <option value="CNAME">CNAME</option>
                    <option value="A">A</option>
                  </select></label>
                <label><span style={label}>Target</span>
                  <input style={input} value={subForm.target}
                    onChange={(e) => setSubForm({ ...subForm, target: e.target.value })} /></label>
                <label><span style={label}>Purpose</span>
                  <input style={input} value={subForm.purpose} placeholder="App API"
                    onChange={(e) => setSubForm({ ...subForm, purpose: e.target.value })} /></label>
              </div>
              <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 14, flexWrap: "wrap" }}>
                <label style={{ display: "flex", gap: 8, fontSize: 13 }}>
                  <input type="checkbox" checked={subForm.proxied}
                    onChange={(e) => setSubForm({ ...subForm, proxied: e.target.checked })} />
                  Cloudflare proxy (orange cloud)
                </label>
                <button disabled={busy !== null} style={primaryBtn}
                  onClick={() => void act("createSubdomain", { action: "createSubdomain", ...subForm })}>
                  {busy === "createSubdomain" ? "Creating…" : "Create subdomain"}
                </button>
                <span style={{ color: C.muted, fontFamily: "monospace", fontSize: 12 }}>
                  {subForm.type} {(subForm.label || "name").toLowerCase()}.mewmax.xyz → {subForm.target || "target"}
                  {subForm.proxied ? " · proxied" : " · DNS only"}
                </span>
              </div>
              {data.siteContent.subdomains.map((s) => (
                <div key={s.label} style={{ display: "flex", gap: 10, alignItems: "center",
                  flexWrap: "wrap", padding: "10px 0", borderTop: `1px solid ${C.border}`, marginTop: 8 }}>
                  <b style={{ fontFamily: "monospace" }}>{s.host}</b>
                  <Pill color={s.state === "live" ? C.green : s.state === "failed" ? C.rose : C.gold}>{s.state}</Pill>
                  <span style={{ color: C.muted, fontSize: 12 }}>
                    {s.type} → {s.target}{s.purpose ? ` · ${s.purpose}` : ""} · {s.detail}
                  </span>
                  <span style={{ flex: 1 }} />
                  <button style={{ ...ghostBtn, color: C.rose }} disabled={busy !== null}
                    onClick={() => void act("deleteSubdomainPlan", { action: "deleteSubdomainPlan", label: s.label })}>
                    Remove plan
                  </button>
                </div>
              ))}
              {data.cloudflareDns.records.length ? (
                <>
                  <b style={{ display: "block", marginTop: 18 }}>Live DNS records</b>
                  {data.cloudflareDns.records.map((r) => (
                    <div key={r.id} style={{ display: "flex", gap: 10, flexWrap: "wrap",
                      padding: "8px 0", borderTop: `1px solid ${C.border}`, fontSize: 13 }}>
                      <Pill color={C.blue}>{r.type}</Pill>
                      <b style={{ fontFamily: "monospace" }}>{r.name}</b>
                      <span style={{ color: C.muted, fontFamily: "monospace" }}>→ {r.content}</span>
                      <Pill color={r.proxied ? C.gold : C.muted}>{r.proxied ? "proxied" : "DNS only"}</Pill>
                    </div>
                  ))}
                </>
              ) : null}
            </div>
          </>
        )}

        {data && tab === "links" && (
          <>
          <div style={{ ...panel, marginBottom: 12 }}>
            <b style={{ color: C.gold }}>Short links</b>
            <p style={{ color: C.muted, fontSize: 13 }}>
              Create mewmax.xyz/&lt;slug&gt; shortcuts, also served at mewmax.xyz/go/&lt;slug&gt;.
              Clicks are counted. Reserved routes and custom page slugs are blocked.
            </p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 12 }}>
              <label><span style={label}>Slug</span>
                <input style={input} value={linkForm.slug} placeholder="app"
                  onChange={(e) => setLinkForm({ ...linkForm, slug: e.target.value })} /></label>
              <label><span style={label}>Target URL</span>
                <input style={input} value={linkForm.target} placeholder="https://…"
                  onChange={(e) => setLinkForm({ ...linkForm, target: e.target.value })} /></label>
              <label><span style={label}>Label</span>
                <input style={input} value={linkForm.label} placeholder="Play Store"
                  onChange={(e) => setLinkForm({ ...linkForm, label: e.target.value })} /></label>
            </div>
            <div style={{ display: "flex", gap: 14, alignItems: "center", marginTop: 14, flexWrap: "wrap" }}>
              <label style={{ display: "flex", gap: 8, fontSize: 13 }}>
                <input type="checkbox" checked={linkForm.enabled}
                  onChange={(e) => setLinkForm({ ...linkForm, enabled: e.target.checked })} />
                Enabled
              </label>
              <button disabled={busy !== null} style={primaryBtn}
                onClick={() => void act("saveLink", { action: "saveLink", ...linkForm })}>
                {busy === "saveLink" ? "Saving…" : "Save short link"}
              </button>
              {linkForm.slug ? <span style={{ color: C.muted, fontFamily: "monospace", fontSize: 12 }}>
                mewmax.xyz/{linkForm.slug.toLowerCase().replace(/^\/+|\/+$/g, "")}
              </span> : null}
            </div>
            {data.siteContent.links.length ? data.siteContent.links.map((l) => (
              <div key={l.slug} style={{ display: "flex", gap: 10, alignItems: "center",
                flexWrap: "wrap", padding: "10px 0", borderTop: `1px solid ${C.border}`, marginTop: 8 }}>
                <b style={{ fontFamily: "monospace" }}>/{l.slug}</b>
                {l.label ? <span>{l.label}</span> : null}
                <span style={{ color: C.muted, fontSize: 12, fontFamily: "monospace" }}>→ {l.target}</span>
                <Pill color={l.enabled ? C.green : C.gold}>{l.enabled ? "enabled" : "disabled"}</Pill>
                <Pill color={C.blue}>{l.clicks} clicks</Pill>
                <span style={{ flex: 1 }} />
                <button style={ghostBtn}
                  onClick={() => { void navigator.clipboard?.writeText(`https://mewmax.xyz/${l.slug}`); setNotice(`Copied https://mewmax.xyz/${l.slug}`); }}>
                  Copy
                </button>
                <button style={ghostBtn} onClick={() => setLinkForm(l)}>Edit</button>
                <button style={{ ...ghostBtn, color: C.rose }} disabled={busy !== null}
                  onClick={() => void act("deleteLink", { action: "deleteLink", slug: l.slug })}>Delete</button>
              </div>
            )) : <p style={{ color: C.muted, fontSize: 13 }}>No short links yet.</p>}
          </div>
          <div style={panel}>
            <b>Key links · live health checked {new Date(data.generatedAt).toLocaleTimeString()}</b>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", marginTop: 12, fontSize: 13 }}>
                <thead><tr>{["Link", "Group", "Status", "Time", "Actions"].map((h) =>
                  <th key={h} style={{ textAlign: "left", color: C.muted, padding: 10 }}>{h}</th>)}</tr></thead>
                <tbody>
                  {data.links.map((l) => (
                    <tr key={l.url} style={{ borderTop: `1px solid ${C.border}` }}>
                      <td style={{ padding: 10 }}><b>{l.label}</b><br />
                        <span style={{ color: C.muted, fontFamily: "monospace", fontSize: 11 }}>{l.url}</span></td>
                      <td style={{ padding: 10 }}>{l.group}</td>
                      <td style={{ padding: 10 }}><Pill color={l.ok ? C.green : C.rose}>{l.status ?? "down"}</Pill></td>
                      <td style={{ padding: 10 }}>{l.ms} ms</td>
                      <td style={{ padding: 10, whiteSpace: "nowrap" }}>
                        <a href={l.url} target="_blank" rel="noreferrer" style={{ color: C.mint, marginRight: 12 }}>Open</a>
                        <button onClick={() => { void navigator.clipboard?.writeText(l.url); setNotice(`Copied ${l.url}`); }}
                          style={{ background: "none", border: 0, color: C.blue, cursor: "pointer", fontWeight: 800, padding: 0 }}>
                          Copy
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </>
        )}

        {data && tab === "architecture" && (
          <>
            <div style={panel}>
              <b>Live architecture</b>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "stretch", marginTop: 16 }}>
                {[
                  ["Phone app", "Expo · camera · geometry", C.mint],
                  ["Vercel", "Website · admin · scan API", C.blue],
                  ["Engine switch", data.engineConfig.defaultEngine, C.gold],
                  ["AI provider", data.readiness.paidKeyConfigured ? "Paid primary" : `Gemini free pool · ${data.readiness.geminiPoolKeys} keys`, C.violet],
                  ["Supabase", "Auth · users · scans · settings", C.green],
                  ["Cloudflare", data.readiness.cloudflareConfigured ? "Token connected" : "Phase 2 · R2 · Queue · Access", C.rose],
                ].map(([title, sub, color], i, arr) => (
                  <div key={title} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div style={{ border: `1px solid ${color}`, borderRadius: 14, padding: 14, background: C.panel2, minWidth: 150 }}>
                      <b style={{ color }}>{title}</b>
                      <div style={{ color: C.muted, fontSize: 12, marginTop: 4 }}>{sub}</div>
                    </div>
                    {i < arr.length - 1 ? <span style={{ color: C.mint, fontWeight: 900 }}>→</span> : null}
                  </div>
                ))}
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(280px,1fr))", gap: 12, marginTop: 12 }}>
              {[
                ["Scoring engines", "Hybrid · Full automated · Full AI Gemini · Full AI paid. One switch, instant rollback, provenance on every scan.", C.gold],
                ["Reliability", "Max 2 provider attempts, structured output, request id, durable job mode, distinct error codes.", C.mint],
                ["Security", "/kv2 login, is_admin gate, server re-checks every admin API. Cloudflare Access after custom domain.", C.rose],
                ["Speed", "Public pages static and cached. Admin, portal and API dynamic and never cached.", C.blue],
              ].map(([title, text, color]) => (
                <div key={title} style={panel}>
                  <b style={{ color }}>{title}</b>
                  <p style={{ color: C.muted, fontSize: 13 }}>{text}</p>
                </div>
              ))}
            </div>
          </>
        )}

        {data && tab === "themes" && (() => {
          const selected =
            data.theme.presets.find((t) => t.id === previewTheme) ??
            data.theme.presets.find((t) => t.id === data.theme.active.preset) ??
            data.theme.presets[0];
          const selectedLive = selected.id === data.theme.active.preset;
          const previous = data.theme.presets.find(
            (t) => t.id === (data.theme.active.previous ?? "app-dark")
          );
          return (
          <>
            <div style={{ ...panel, marginBottom: 12 }}>
              <b>Website themes</b>
              <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.6 }}>
                Complete site designs, not colour swaps. Same content, links, pricing,
                blog, FAQ and creator program in every theme. Only layout, hero,
                typography, navigation, cards, buttons and footer change.
                App Theme is primary and default. Preview first, apply instantly,
                switch back anytime. Live now:{" "}
                <b style={{ color: C.gold }}>
                  {data.theme.presets.find((t) => t.id === data.theme.active.preset)?.name ?? data.theme.active.preset}
                </b>{" "}
                · v{data.theme.active.version}
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
                <button disabled={busy !== null || !previous || previous.id === data.theme.active.preset}
                  onClick={() => void act("theme", { action: "rollbackTheme" })}
                  style={{ ...ghostBtn, opacity: previous && previous.id !== data.theme.active.preset ? 1 : 0.5 }}>
                  Rollback to {previous?.name ?? "App Theme"}
                </button>
                <button disabled={busy !== null || data.theme.active.preset === "app-dark"}
                  onClick={() => void act("theme", { action: "setTheme", preset: "app-dark" })}
                  style={{ ...ghostBtn, opacity: data.theme.active.preset === "app-dark" ? 0.5 : 1 }}>
                  Switch back to App Theme
                </button>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(300px,1fr))", gap: 12 }}>
              {data.theme.presets.map((t) => {
                const active = data.theme.active.preset === t.id;
                const isSelected = selected.id === t.id;
                return (
                  <div key={t.id} style={{ ...panel, padding: 14, borderColor: isSelected ? C.mint : C.border }}>
                    <div aria-hidden="true" style={{ position: "relative", height: 210, borderRadius: 12, overflow: "hidden", marginBottom: 14, background: "#0a0f0c", pointerEvents: "none" }}>
                      <iframe title={`${t.name} miniature homepage preview`} src={`${SITE_URL}/?preview=${t.id}`}
                        loading="lazy" tabIndex={-1}
                        style={{ width: 1200, height: 760, border: 0, transform: "scale(0.29)", transformOrigin: "top left" }} />
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                      <b>{t.name}</b>
                      {active ? <Pill>Live now</Pill> : t.id === "app-dark" ? <Pill>Primary</Pill> : null}
                    </div>
                    <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.55 }}>{t.mood}</p>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6, margin: "10px 0 14px" }}>
                      {t.traits.map((trait) => (
                        <span key={trait} style={{ border: `1px solid ${C.border}`, borderRadius: 999, padding: "4px 9px", fontSize: 11, color: C.muted }}>{trait}</span>
                      ))}
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <button onClick={() => setPreviewTheme(t.id)} style={ghostBtn}
                        aria-pressed={isSelected}>
                        {isSelected ? "Previewing below" : "Preview"}
                      </button>
                      <button disabled={busy !== null || active}
                        onClick={() => void act("theme", { action: "setTheme", preset: t.id })}
                        style={{ background: active ? C.panel2 : C.mint,
                          color: active ? C.muted : "#04110e", border: 0, borderRadius: 999,
                          padding: "10px 16px", fontWeight: 900,
                          cursor: active ? "default" : "pointer" }}>
                        {active ? "Active theme" : busy === "theme" ? "Applying..." : "Apply instantly"}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div style={{ ...panel, marginTop: 12 }}>
              <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", gap: 12, alignItems: "center" }}>
                <div>
                  <b>{selected.name}{selectedLive ? " · live now" : " · preview only"}</b>
                  <p style={{ color: C.muted, fontSize: 13, margin: "6px 0 0" }}>
                    Real homepage in this theme. Nothing changes for visitors until you apply.
                  </p>
                </div>
                <div role="group" aria-label="Preview device" style={{ display: "flex", gap: 8 }}>
                  {(["desktop", "phone"] as const).map((d) => (
                    <button key={d} onClick={() => setPreviewDevice(d)} aria-pressed={previewDevice === d}
                      style={{ ...ghostBtn, borderColor: previewDevice === d ? C.mint : C.border,
                        color: previewDevice === d ? C.mint : C.text }}>
                      {d === "desktop" ? "Desktop" : "Phone"}
                    </button>
                  ))}
                </div>
              </div>
              <div style={{ marginTop: 14, borderRadius: 14, overflow: "hidden", border: `1px solid ${C.border}`,
                background: "#0a0f0c", display: "flex", justifyContent: "center" }}>
                <iframe key={`${selected.id}-${previewDevice}`}
                  title={`${selected.name} ${previewDevice} homepage preview`}
                  src={`${SITE_URL}/?preview=${selected.id}`}
                  style={{ border: 0, width: previewDevice === "phone" ? 390 : "100%",
                    maxWidth: "100%", height: previewDevice === "phone" ? 780 : 640 }} />
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 14, alignItems: "center" }}>
                <button disabled={busy !== null || selectedLive}
                  onClick={() => void act("theme", { action: "setTheme", preset: selected.id })}
                  style={{ ...primaryBtn, opacity: selectedLive ? 0.5 : 1 }}>
                  {selectedLive ? "This theme is live" : `Apply ${selected.name} instantly`}
                </button>
                <a href={`${SITE_URL}/?preview=${selected.id}`} target="_blank" rel="noreferrer"
                  style={{ color: C.mint, fontSize: 13, fontWeight: 800 }}>
                  Open private preview link
                </a>
                <span style={{ color: C.muted, fontSize: 12 }}>
                  Preview link renders this theme for that tab only. It never saves.
                </span>
              </div>
            </div>
            <div style={{ ...panel, marginTop: 12 }}>
              <b>Visitor light and dark</b>
              <p style={{ color: C.muted, fontSize: 13, lineHeight: 1.6 }}>
                App Theme visitors land on the primary look below. When the visitor
                toggle is enabled, their own sun and moon choice persists for them.
                Warm Mint always renders as designed.
              </p>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 10 }}>
                <button disabled={busy !== null || (data.theme.active.primary ?? "dark") === "dark"}
                  onClick={() => void act("theme", { action: "setTheme", primary: "dark" })}
                  style={{ ...ghostBtn, borderColor: (data.theme.active.primary ?? "dark") === "dark" ? C.mint : C.border }}>
                  {(data.theme.active.primary ?? "dark") === "dark" ? "Primary: Dark app theme" : "Make dark primary"}
                </button>
                <button disabled={busy !== null || data.theme.active.primary === "light"}
                  onClick={() => void act("theme", { action: "setTheme", primary: "light" })}
                  style={{ ...ghostBtn, borderColor: data.theme.active.primary === "light" ? C.mint : C.border }}>
                  {data.theme.active.primary === "light" ? "Primary: Light" : "Make light primary"}
                </button>
                <button disabled={busy !== null}
                  onClick={() => void act("theme", { action: "setTheme", toggleEnabled: data.theme.active.toggleEnabled === false })}
                  style={{ ...ghostBtn, borderColor: data.theme.active.toggleEnabled !== false ? C.mint : C.border }}>
                  Visitor toggle: {data.theme.active.toggleEnabled !== false ? "Enabled" : "Disabled"}
                </button>
              </div>
            </div>
          </>
          );
        })()}

        {data && tab === "controls" && (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 12 }}>
            <div style={panel}>
              <b>Scoring engine switch</b>
              <p style={{ color: C.muted, fontSize: 13 }}>
                Applies to new scans immediately. No app update. Automated stays capped at 5% rollout until you approve it.
              </p>
              {([
                { title: "Default engine", value: engine, setter: setEngine },
                { title: "Rollout engine", value: rollEngine, setter: setRollEngine },
                { title: "Shadow engine (logged only)", value: shadow, setter: setShadow },
              ] as { title: string; value: string; setter: (v: string) => void }[])
                .map(({ title, value, setter }) => (
                <label key={title} style={{ display: "block", marginTop: 14 }}>
                  <span style={label}>{title}</span>
                  <select value={value}
                    onChange={(e) => setter(e.target.value)}
                    style={{ display: "block", width: "100%", marginTop: 6, background: C.panel2,
                      color: C.text, border: `1px solid ${C.border}`, borderRadius: 10, padding: 11 }}>
                    {title !== "Default engine" ? <option value="">None</option> : null}
                    <option value="ai-gemini-full">Full AI · Gemini</option>
                    <option value="ai-paid-provider">Full AI · paid provider</option>
                    <option value="hybrid-v6">Hybrid · automated + AI</option>
                    <option value="automated-v1">Full automated · guarded</option>
                  </select>
                </label>
              ))}
              <label style={{ display: "block", marginTop: 14 }}>
                <span style={label}>Rollout percent · {rollPct}%</span>
                <input type="range" min={0} max={100} value={rollPct}
                  onChange={(e) => setRollPct(Number(e.target.value))}
                  style={{ width: "100%", marginTop: 8 }} />
              </label>
              <label style={{ display: "flex", gap: 8, marginTop: 12, fontSize: 13 }}>
                <input type="checkbox" checked={autoApproved}
                  onChange={(e) => setAutoApproved(e.target.checked)} />
                Automated approved after held-out evaluation
              </label>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginTop: 18 }}>
                <button disabled={busy !== null}
                  onClick={() => void act("engine", { action: "setEngine", defaultEngine: engine,
                    rolloutEngine: rollEngine || null, rolloutPercent: rollPct,
                    shadowEngine: shadow || null, automatedApproved: autoApproved })}
                  style={{ background: C.mint, color: "#04110e", border: 0, borderRadius: 999,
                    padding: "11px 18px", fontWeight: 900, cursor: "pointer" }}>
                  {busy === "engine" ? "Saving…" : "Save switch"}
                </button>
                <button disabled={busy !== null}
                  onClick={() => void act("rollback", { action: "rollbackHybrid" })}
                  style={{ background: C.panel2, color: C.gold, border: `1px solid ${C.gold}`,
                    borderRadius: 999, padding: "11px 18px", fontWeight: 900, cursor: "pointer" }}>
                  Rollback to hybrid
                </button>
              </div>
            </div>
            <div style={panel}>
              <b>Website speed</b>
              <p style={{ color: C.muted, fontSize: 13 }}>
                Revalidate and warm key public pages so the next visitor hits baked cache. Admin pages are never warmed or cached.
              </p>
              <button disabled={busy !== null}
                onClick={() => void act("warm", { action: "warmPages" })}
                style={{ background: C.blue, color: "#04101f", border: 0, borderRadius: 999,
                  padding: "11px 18px", fontWeight: 900, cursor: "pointer" }}>
                {busy === "warm" ? "Warming…" : "Warm public pages"}
              </button>
              <hr style={{ borderColor: C.border, margin: "22px 0" }} />
              <b>App switches</b>
              <p style={{ color: C.muted, fontSize: 13 }}>
                Maintenance, announcement, feature switches and trial length live in App settings, already wired to the app.
              </p>
              <Link href="/admin/settings" style={{ color: C.mint, fontWeight: 900 }}>
                Open app settings →
              </Link>
              <hr style={{ borderColor: C.border, margin: "22px 0" }} />
              <b>Readiness</b>
              <p style={{ fontSize: 13 }}>
                Paid key: <Pill color={data.readiness.paidKeyConfigured ? C.green : C.gold}>
                  {data.readiness.paidKeyConfigured ? "configured" : "not yet"}</Pill><br /><br />
                Supabase service: <Pill color={data.readiness.supabaseService ? C.green : C.rose}>
                  {data.readiness.supabaseService ? "connected" : "missing"}</Pill><br /><br />
                Cloudflare: <Pill color={data.readiness.cloudflareConfigured ? C.green : C.gold}>
                  {data.readiness.cloudflareConfigured ? "token connected" : "phase 2"}</Pill>
              </p>
            </div>
          </div>
        )}

        <p style={{ color: C.muted, fontSize: 12, marginTop: 26 }}>
          {data ? `Live data generated ${new Date(data.generatedAt).toLocaleString()}. ` : ""}
          Admin gate unchanged: non-admins see 404 here and on every admin API.
        </p>
      </div>
    </div>
  );
}

export default function AdminHomePage() {
  return <AdminGate>{(token) => <ControlCentre token={token} />}</AdminGate>;
}
