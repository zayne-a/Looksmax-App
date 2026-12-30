"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, Eyebrow } from "@/components/ui";
import { OWNER_ADMIN_EMAILS } from "@/lib/admin";
import { useAdmin, useAdminToken } from "@/components/admin/AdminShell";
import { AdminSkeleton } from "@/components/admin/ui";

/**
 * /admin/users — owner admins + Pro grants (2026-10-22, Zayne's
 * rule). The two owner emails are locked rows: they always hold
 * is_admin + is_premium (every plan free, full panel access) and can
 * never be revoked. Below them, any admin can grant Pro to another
 * email or to a full Account ID — it applies immediately when the
 * account exists, or automatically at signup for an email grant
 * when it doesn't (the profiles INSERT trigger reads
 * public.pro_grants). Account ID grants cover guest accounts,
 * which have no email.
 *
 * Everything talks to /api/admin/pro with the session's Bearer
 * token; the server re-checks is_admin on every call, so this page's
 * gate is only cosmetic (same pattern as /admin/content).
 */


interface Grant {
  email: string | null;
  user_id: string | null;
  granted_by: string | null;
  created_at: string;
}

const labelCls =
  "mb-1.5 block text-[11px] font-bold uppercase tracking-[0.22em] text-gold";

const pillCls =
  "rounded-full border border-gold/40 bg-gold/10 px-2 py-0.5 font-bold uppercase tracking-widest text-gold-soft";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function AdminUsersPage() {
  const token = useAdminToken();
  const { confirm, toast } = useAdmin();
  const [loaded, setLoaded] = useState(false);
  const [grants, setGrants] = useState<Grant[]>([]);
  const [grantInput, setGrantInput] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [busyGrant, setBusyGrant] = useState<string | null>(null);

  const load = useCallback(async (tok: string) => {
    try {
      const res = await fetch("/api/admin/pro", {
        headers: { Authorization: `Bearer ${tok}` },
      });
      if (!res.ok) return false;
      const json = (await res.json()) as { grants?: Grant[] };
      setGrants(Array.isArray(json.grants) ? json.grants : []);
      return true;
    } catch {
      return false;
    }
  }, []);

  useEffect(() => {
    void load(token).finally(() => setLoaded(true));
  }, [load, token]);

  const grant = async () => {
    const value = grantInput.trim();
    if (!value) {
      setStatus("Enter an email address or a full Account ID first.");
      return;
    }
    const isAccountId =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        value
      );
    setBusy(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/pro", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(isAccountId ? { accountId: value } : { email: value }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
        appliedNow?: boolean;
        alreadyOwner?: boolean;
        recorded?: boolean;
      };
      if (!res.ok) {
        setStatus(json.error ?? "Grant failed — try again.");
        return;
      }
      setGrantInput("");
      setStatus(
        json.alreadyOwner
          ? "That account is an owner admin — it already has every plan free."
          : json.appliedNow
            ? json.recorded === false
              ? "Pro granted — it's live on their account now. No grant row yet: apply the Account ID migration to list guest grants here."
              : "Pro granted — it's live on their account now."
            : "Grant saved — Pro switches on automatically when they sign up with this email."
      );
      await load(token);
    } catch {
      setStatus("Grant failed — check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (g: Grant) => {
    const label = g.email ?? `Account ID ${g.user_id ?? ""}`;
    if (!(await confirm({ title: `Revoke Pro for ${label}?`, body: "Their account drops back to the free plan.", confirmLabel: "Revoke Pro", danger: true }))) return;
    setBusyGrant(g.user_id ?? g.email);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/pro", {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(g.user_id ? { accountId: g.user_id } : { email: g.email }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) {
        setStatus(json.error ?? "Revoke failed — try again.");
        return;
      }
      setStatus(`Pro revoked for ${label}.`);
      await load(token);
    } catch {
      setStatus("Revoke failed — check your connection and try again.");
    } finally {
      setBusyGrant(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl">
      {!loaded ? <AdminSkeleton /> : (
        <>
      <Eyebrow>Users &amp; Pro · admin</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-bone sm:text-4xl">
        Admins &amp; Pro grants
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        The two owner accounts below run everything — every plan free,
        full panel access, impossible to revoke. Grant Pro to any
        other email or full Account ID and it lands instantly, or
        automatically the moment they sign up with that email.
      </p>
          {/* Owner admins — locked rows */}
          <h2 className="mt-10 font-display text-xl font-extrabold text-bone">
            Owner admins
          </h2>
          <div className="mt-4 space-y-3">
            {OWNER_ADMIN_EMAILS.map((owner) => (
              <Card key={owner} className="!p-4">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-display text-sm font-bold text-bone">
                      {owner}
                    </p>
                    <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                      <span className={pillCls}>Owner admin</span>
                      <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-bold uppercase tracking-widest text-bone">
                        All plans free
                      </span>
                      <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-bold uppercase tracking-widest text-bone">
                        Full access
                      </span>
                    </p>
                  </div>
                  <span className="shrink-0 text-[11px] font-bold uppercase tracking-widest text-muted">
                    🔒 Locked
                  </span>
                </div>
              </Card>
            ))}
          </div>
          <p className="mt-3 text-xs leading-relaxed text-muted">
            Owner admins keep admin + Pro permanently — there is no
            revoke for these two accounts, here or anywhere else.
          </p>

          {/* Grant form */}
          <h2 className="mt-10 font-display text-xl font-extrabold text-bone">
            Grant Pro
          </h2>
          <Card className="mt-4">
            <label className="block">
              <span className={labelCls}>Email or Account ID</span>
              <input
                value={grantInput}
                onChange={(e) => setGrantInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") void grant();
                }}
                type="text"
                maxLength={254}
                className="input-premium w-full"
                placeholder="someone@example.com or full Account ID"
              />
            </label>
            <p className="mt-2 text-xs leading-relaxed text-muted">
              If they already have an account, Pro switches on right
              now. An email grant for someone without an account
              waits and applies automatically when they sign up with
              that exact email. An Account ID is the full ID the app
              copies from the profile screen.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4">
              <Button
                onClick={() => void grant()}
                disabled={busy}
                className="px-6 py-2.5 text-xs"
              >
                {busy ? "Granting…" : "Grant Pro"}
              </Button>
              {status && (
                <span className="text-xs font-semibold text-gold-soft">
                  {status}
                </span>
              )}
            </div>
          </Card>

          {/* Grants list */}
          <h2 className="mt-10 font-display text-xl font-extrabold text-bone">
            Pro grants ({grants.length})
          </h2>
          {grants.length === 0 ? (
            <Card className="mt-4">
              <p className="font-display text-lg font-bold text-bone">
                No grants yet
              </p>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                Nobody has been granted Pro yet. Add an email or an
                Account ID above — owners are already covered and
                never appear here.
              </p>
            </Card>
          ) : (
            <div className="mt-4 space-y-3">
              {grants.map((g) => (
                <Card key={g.user_id ?? g.email ?? ""} className="!p-4">
                  <div className="flex flex-wrap items-center gap-4">
                    <div className="min-w-0 flex-1">
                      <p className="break-all font-display text-sm font-bold text-bone">
                        {g.email ?? g.user_id}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted">
                        {g.granted_by
                          ? `Granted by ${g.granted_by}`
                          : "Granted"}
                        {g.created_at ? ` · ${formatDate(g.created_at)}` : ""}
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      onClick={() => void revoke(g)}
                      disabled={busyGrant !== null}
                      className="shrink-0 px-4 py-2 text-xs"
                    >
                      {busyGrant === (g.user_id ?? g.email) ? "Revoking…" : "Revoke"}
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}

          <UserDirectory
            token={token}
            onProChanged={() => void load(token)}
          />
        </>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* User directory — search every profile by email or full Account    */
/* ID, manage Pro + admin flags. Search + admin-flag changes go      */
/* through /api/admin/users; Pro grant/revoke reuses /api/admin/pro   */
/* by Account ID, so guest accounts with no email work too (same     */
/* semantics as the grant list above). Owner rows are locked.        */
/* ------------------------------------------------------------------ */

interface DirectoryUser {
  id: string;
  email: string | null;
  created_at: string;
  is_premium: boolean;
  is_admin: boolean;
  is_owner: boolean;
  scan_count: number;
  tags: string[];
}

const USER_FILTERS = [
  { id: "app", label: "App users" },
  { id: "all", label: "All" },
  { id: "discord", label: "Discord" },
  { id: "team", label: "Team" },
  { id: "admins", label: "Admins" },
] as const;
type UserFilter = (typeof USER_FILTERS)[number]["id"];

function tagCls(tag: string): string {
  if (tag === "Owner") return "border-gold/50 bg-gold/15 text-gold-soft";
  if (tag === "Admin") return "border-rose-400/40 bg-rose-400/10 text-rose-200";
  if (tag.startsWith("Team")) return "border-violet-400/40 bg-violet-400/10 text-violet-200";
  if (tag === "Discord") return "border-indigo-400/40 bg-indigo-400/10 text-indigo-200";
  if (tag === "App user") return "border-[#5EEAD4]/40 bg-[#5EEAD4]/10 text-[#5EEAD4]";
  return "border-white/15 bg-white/[0.05] text-zinc-400";
}

interface UserDetail {
  id: string;
  email: string | null;
  is_premium: boolean;
  is_admin: boolean;
  is_owner: boolean;
  active_plan_id: string | null;
  profile_created_at: string;
  auth: { created_at: string; last_sign_in_at: string | null; providers: string[]; is_anonymous: boolean } | null;
  activity: {
    app_opens: number; first_seen_at: string; last_seen_at: string;
    platform: string | null; device_model: string | null; os_name: string | null;
    os_version: string | null; app_version: string | null; language: string | null;
    timezone: string | null; country: string | null; region: string | null; city: string | null;
  } | null;
  counts: { scans: number | null; coach_messages: number | null; daily_logs: number | null; checkins: number | null; plans: number | null };
  recent_scans: { id: string; created_at: string; overall_score: number | null }[];
  pro_grants: { email: string | null; granted_by: string | null; created_at: string }[];
  coach_profile_updated_at: string | null;
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-white/[0.06] py-2.5 last:border-0">
      <span className="shrink-0 text-[11px] font-extrabold uppercase tracking-[0.14em] text-zinc-500">{label}</span>
      <span className="min-w-0 break-words text-right text-sm font-semibold text-bone">{value}</span>
    </div>
  );
}

function UserDetailDrawer({ detail, loading, onClose }: { detail: UserDetail | null; loading: boolean; onClose: () => void }) {
  const { toast } = useAdmin();
  const fmt = (v: string | null | undefined) => (v ? new Date(v).toLocaleString("en-IN") : "Not collected yet");
  const a = detail?.activity;
  const place = a ? [a.city, a.region, a.country].filter(Boolean).join(", ") : "";
  return (
    <div className="fixed inset-0 z-[75]" role="dialog" aria-modal="true" aria-label="User detail">
      <div className="absolute inset-0 bg-black/70" onClick={onClose} />
      <aside className="absolute inset-y-0 right-0 flex w-[min(460px,100vw)] flex-col border-l border-white/10 bg-[#0d0d10] shadow-2xl">
        <div className="flex items-center gap-3 border-b border-white/10 px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="truncate font-display text-lg font-extrabold text-bone">{detail?.email ?? "Guest account"}</p>
            <p className="text-xs text-zinc-500">Full operational detail</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close user detail" className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 text-bone transition hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4]">✕</button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading || !detail ? (
            <div className="animate-pulse space-y-3">
              {Array.from({ length: 8 }).map((_, i) => <div key={i} className="h-10 rounded-xl bg-white/[0.06]" />)}
            </div>
          ) : (
            <>
              <button
                type="button"
                onClick={() => { void navigator.clipboard?.writeText(detail.id); toast("Account ID copied."); }}
                className="w-full rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:border-[#5EEAD4]/50"
              >
                <span className="block text-[11px] font-extrabold uppercase tracking-[0.14em] text-zinc-500">Supabase / Account ID · tap to copy</span>
                <span className="mt-1 block break-all font-mono text-[13px] text-bone">{detail.id}</span>
              </button>

              <h3 className="mb-1 mt-6 font-display text-sm font-extrabold uppercase tracking-wider text-[#5EEAD4]">Activity</h3>
              <DetailRow label="App opens" value={a ? String(a.app_opens) : "Not collected yet"} />
              <DetailRow label="First seen" value={fmt(a?.first_seen_at ?? detail.profile_created_at)} />
              <DetailRow label="Last seen" value={fmt(a?.last_seen_at ?? detail.auth?.last_sign_in_at)} />
              <DetailRow label="Joined" value={fmt(detail.profile_created_at)} />
              <DetailRow label="Last sign-in" value={fmt(detail.auth?.last_sign_in_at)} />
              <DetailRow label="Sign-in" value={detail.auth ? (detail.auth.is_anonymous ? "Anonymous device" : detail.auth.providers.join(", ") || "Email") : "Unknown"} />

              <h3 className="mb-1 mt-6 font-display text-sm font-extrabold uppercase tracking-wider text-[#5EEAD4]">Device & place</h3>
              <DetailRow label="Platform" value={a?.platform ?? "Not collected yet"} />
              <DetailRow label="Device" value={a?.device_model ?? "Not collected yet"} />
              <DetailRow label="OS" value={[a?.os_name, a?.os_version].filter(Boolean).join(" ") || "Not collected yet"} />
              <DetailRow label="App version" value={a?.app_version ?? "Not collected yet"} />
              <DetailRow label="Language" value={a?.language ?? "Not collected yet"} />
              <DetailRow label="Timezone" value={a?.timezone ?? "Not collected yet"} />
              <DetailRow label="Approx. location" value={place || "Not collected yet"} />

              <h3 className="mb-1 mt-6 font-display text-sm font-extrabold uppercase tracking-wider text-[#5EEAD4]">Usage</h3>
              <DetailRow label="Face scans" value={detail.counts.scans == null ? "Unknown" : String(detail.counts.scans)} />
              <DetailRow label="Coach messages" value={detail.counts.coach_messages == null ? "Unknown" : String(detail.counts.coach_messages)} />
              <DetailRow label="Daily logs" value={detail.counts.daily_logs == null ? "Unknown" : String(detail.counts.daily_logs)} />
              <DetailRow label="Check-ins" value={detail.counts.checkins == null ? "Unknown" : String(detail.counts.checkins)} />
              <DetailRow label="Plans" value={detail.counts.plans == null ? "Unknown" : String(detail.counts.plans)} />
              <DetailRow label="Coach profile" value={detail.coach_profile_updated_at ? `Updated ${fmt(detail.coach_profile_updated_at)}` : "None saved"} />
              <DetailRow label="Active plan" value={detail.active_plan_id ?? "None"} />

              <h3 className="mb-1 mt-6 font-display text-sm font-extrabold uppercase tracking-wider text-[#5EEAD4]">Pro & access</h3>
              <DetailRow label="Pro" value={detail.is_premium ? "Active" : "Free"} />
              <DetailRow label="Admin" value={detail.is_owner ? "Owner admin" : detail.is_admin ? "Admin" : "No"} />
              <DetailRow label="Pro grants" value={detail.pro_grants.length ? detail.pro_grants.map((g) => `${fmt(g.created_at)}${g.granted_by ? ` by ${g.granted_by}` : ""}`).join(" · ") : "None recorded"} />

              <h3 className="mb-2 mt-6 font-display text-sm font-extrabold uppercase tracking-wider text-[#5EEAD4]">Recent scans</h3>
              {detail.recent_scans.length === 0 ? (
                <p className="text-sm text-zinc-500">No scans yet.</p>
              ) : detail.recent_scans.map((scan) => (
                <DetailRow key={scan.id} label={new Date(scan.created_at).toLocaleDateString("en-IN")} value={scan.overall_score == null ? "Scored" : `PSL ${Number(scan.overall_score).toFixed(1)} / 8`} />
              ))}
              <p className="mb-4 mt-6 text-xs leading-relaxed text-zinc-500">
                Location is coarse city, region and country from the network edge. No precise GPS and no IP address are stored.
              </p>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function UserDirectory({
  token,
  onProChanged,
}: {
  token: string;
  onProChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [category, setCategory] = useState<UserFilter>("app");
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const { confirm, toast } = useAdmin();
  const [detail, setDetail] = useState<UserDetail | null>(null);
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);

  const openDetail = async (u: DirectoryUser) => {
    setDetailOpen(true);
    setDetailLoading(true);
    setDetail(null);
    try {
      const res = await fetch(`/api/admin/users?detail=${encodeURIComponent(u.id)}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await res.json().catch(() => ({}))) as { detail?: UserDetail; error?: string };
      if (!res.ok || !json.detail) {
        toast(json.error ?? "Could not load user detail.", "error");
        setDetailOpen(false);
        return;
      }
      setDetail(json.detail);
    } catch {
      toast("Could not load user detail.", "error");
      setDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  const search = useCallback(
    async (term: string, cat: UserFilter = category) => {
      try {
        const res = await fetch(
          `/api/admin/users?q=${encodeURIComponent(term)}&category=${cat}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) {
          setStatus("Search failed — try again.");
          return;
        }
        const json = (await res.json()) as { users?: DirectoryUser[]; counts?: Record<string, number> };
        setUsers(Array.isArray(json.users) ? json.users : []);
        setCounts(json.counts ?? {});
        setLoaded(true);
      } catch {
        setStatus("Search failed — check your connection.");
      }
    },
    [token, category]
  );

  useEffect(() => {
    void search(q, category);
    // Category change refetches; typing searches on Enter/button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category]);

  const act = async (
    u: DirectoryUser,
    action: "grant" | "revoke" | "make_admin" | "remove_admin"
  ) => {
    const label = u.email ?? `guest account ${u.id.slice(0, 8)}…`;
    if (action === "revoke") {
      if (!(await confirm({ title: `Revoke Pro for ${label}?`, body: "Their account drops back to the free plan.", confirmLabel: "Revoke Pro", danger: true }))) return;
    }
    if (action === "remove_admin") {
      if (!(await confirm({ title: `Remove admin access for ${label}?`, body: "They will no longer be able to open this panel.", confirmLabel: "Remove admin", danger: true }))) return;
    }
    setBusyId(u.id);
    setStatus(null);
    try {
      const isProAction = action === "grant" || action === "revoke";
      const res = await fetch(isProAction ? "/api/admin/pro" : "/api/admin/users", {
        method: isProAction && action === "revoke" ? "DELETE" : "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(
          isProAction
            ? { accountId: u.id }
            : { userId: u.id, admin: action === "make_admin" }
        ),
      });
      const json = (await res.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!res.ok) {
        setStatus(json.error ?? "That action failed — try again.");
        return;
      }
      setStatus(
        action === "grant"
          ? `Pro granted to ${label}.`
          : action === "revoke"
            ? `Pro revoked for ${label}.`
            : action === "make_admin"
              ? `${label} is now an admin.`
              : `Admin removed for ${label}.`
      );
      if (isProAction) onProChanged();
      await search(q);
    } catch {
      setStatus("That action failed — check your connection.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <>
      <h2 className="mt-12 font-display text-xl font-extrabold text-bone">
        User directory
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
        Tagged by real source: app activity, Discord identity, team
        records, admin flag and owner email. App users show first;
        switch to All, Discord, Team or Admins when needed.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void search(q);
          }}
          type="search"
          maxLength={100}
          className="input-premium w-full"
          placeholder="Search by email or full Account ID…"
        />
        <Button
          onClick={() => void search(q)}
          className="shrink-0 px-6 py-2.5 text-xs"
        >
          Search
        </Button>
      </div>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="User type filter">
        {USER_FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            role="tab"
            aria-selected={category === f.id}
            onClick={() => setCategory(f.id)}
            className={`rounded-full border px-4 py-2 text-xs font-extrabold transition ${
              category === f.id
                ? "border-[#5EEAD4] bg-[#5EEAD4] text-black"
                : "border-white/15 bg-white/[0.04] text-bone hover:border-[#5EEAD4]/60"
            }`}
          >
            {f.label}{counts[f.id] != null ? ` · ${counts[f.id]}` : ""}
          </button>
        ))}
      </div>
      {status && (
        <p className="mt-3 text-xs font-semibold text-gold-soft">{status}</p>
      )}
      <div className="mt-4 space-y-3">
        {loaded && users.length === 0 ? (
          <Card>
            <p className="text-sm text-muted">
              No {USER_FILTERS.find((f) => f.id === category)?.label.toLowerCase()} match that search.
            </p>
          </Card>
        ) : (
          users.map((u) => (
            <Card key={u.id} className="!p-4">
              <div className="flex flex-wrap items-center gap-4">
                <button type="button" onClick={() => void openDetail(u)} className="min-w-0 flex-1 text-left" aria-label={`Open detail for ${u.email ?? "guest account"}`}>
                  <p className="truncate font-display text-sm font-bold text-bone underline-offset-4 hover:underline">
                    {u.email ?? "Guest account"}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    {(u.tags ?? []).map((tag) => (
                      <span key={tag} className={`rounded-full border px-2 py-0.5 font-bold uppercase tracking-widest ${tagCls(tag)}`}>
                        {tag}
                      </span>
                    ))}
                    {u.is_premium && (
                      <span className="rounded-full border border-white/15 bg-white/[0.05] px-2 py-0.5 font-bold uppercase tracking-widest text-bone">
                        Pro
                      </span>
                    )}
                    <span>
                      ID {u.id.slice(0, 8)}… · Joined{" "}
                      {formatDate(u.created_at)} · {u.scan_count}{" "}
                      {u.scan_count === 1 ? "scan" : "scans"}
                    </span>
                  </p>
                </button>
                {!u.is_owner && (
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {u.is_premium ? (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "revoke")}
                        disabled={busyId === u.id}
                        className="px-4 py-2 text-xs"
                      >
                        Revoke Pro
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "grant")}
                        disabled={busyId === u.id}
                        className="px-4 py-2 text-xs"
                      >
                        Grant Pro
                      </Button>
                    )}
                    {u.is_admin ? (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "remove_admin")}
                        disabled={busyId === u.id}
                        className="px-4 py-2 text-xs"
                      >
                        Remove admin
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "make_admin")}
                        disabled={busyId === u.id}
                        className="px-4 py-2 text-xs"
                      >
                        Make admin
                      </Button>
                    )}
                  </div>
                )}
                {u.is_owner && (
                  <span className="shrink-0 text-[11px] font-bold uppercase tracking-widest text-muted">
                    🔒 Locked
                  </span>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
      {detailOpen ? (
        <UserDetailDrawer detail={detail} loading={detailLoading} onClose={() => setDetailOpen(false)} />
      ) : null}
    </>
  );
}
