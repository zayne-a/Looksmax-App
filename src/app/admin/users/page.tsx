"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button, Card, Eyebrow } from "@/components/ui";
import { getSupabase } from "@/lib/supabase";
import { OWNER_ADMIN_EMAILS } from "@/lib/admin";
import { AdminChecking } from "@/components/admin/AdminGate";
import NotFoundExperience from "@/components/NotFoundExperience";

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

type Gate = "loading" | "denied" | "ready";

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
  const [gate, setGate] = useState<Gate>("loading");
  const [token, setToken] = useState<string | null>(null);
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

  // Gate: same pattern as /admin/content — session token, then a
  // probe load; a 404 lands on the not-found state.
  useEffect(() => {
    let live = true;
    void (async () => {
      const sb = getSupabase();
      if (!sb) {
        if (live) setGate("denied");
        return;
      }
      const { data } = await sb.auth.getSession();
      const tok = data.session?.access_token ?? null;
      if (!tok) {
        if (live) setGate("denied");
        return;
      }
      const ok = await load(tok);
      if (!live) return;
      if (!ok) {
        setGate("denied");
        return;
      }
      setToken(tok);
      setGate("ready");
    })();
    return () => {
      live = false;
    };
  }, [load]);

  const grant = async () => {
    if (!token) return;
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
    if (!token) return;
    const label = g.email ?? `Account ID ${g.user_id ?? ""}`;
    if (
      !window.confirm(
        `Revoke Pro for ${label}? Their account drops back to the free plan.`
      )
    ) {
      return;
    }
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
    <div className="mx-auto w-full max-w-4xl px-4 py-12 sm:py-16">
      {gate === "loading" && <AdminChecking />}

      {gate === "denied" && <NotFoundExperience />}

      {gate === "ready" && token && (
        <>
      <Eyebrow>Users &amp; Pro · admin</Eyebrow>
      <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-bone sm:text-4xl">
        Admins &amp; Pro grants
      </h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted">
        The two owner accounts below run everything — every plan free,
        full panel access, impossible to revoke. Grant Pro to any
        other email or full Account ID and it lands instantly, or
        automatically the moment they sign up with that email.{" "}
        <Link href="/admin" className="font-semibold text-gold hover:underline">
          Admin home →
        </Link>{" "}
        <Link href="/admin/content" className="font-semibold text-gold hover:underline">
          All content →
        </Link>{" "}
        <Link href="/admin/portal" className="font-semibold text-gold hover:underline">
          Portal review queues →
        </Link>{" "}
        <Link href="/admin/forum" className="font-semibold text-gold hover:underline">
          Forum →
        </Link>{" "}
        <Link href="/admin/settings" className="font-semibold text-gold hover:underline">
          App settings →
        </Link>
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
}

function UserDirectory({
  token,
  onProChanged,
}: {
  token: string;
  onProChanged: () => void;
}) {
  const [q, setQ] = useState("");
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [status, setStatus] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const search = useCallback(
    async (term: string) => {
      try {
        const res = await fetch(
          `/api/admin/users?q=${encodeURIComponent(term)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!res.ok) {
          setStatus("Search failed — try again.");
          return;
        }
        const json = (await res.json()) as { users?: DirectoryUser[] };
        setUsers(Array.isArray(json.users) ? json.users : []);
        setLoaded(true);
      } catch {
        setStatus("Search failed — check your connection.");
      }
    },
    [token]
  );

  useEffect(() => {
    void search("");
  }, [search]);

  const act = async (
    u: DirectoryUser,
    action: "grant" | "revoke" | "make_admin" | "remove_admin"
  ) => {
    const label = u.email ?? `guest account ${u.id.slice(0, 8)}…`;
    if (action === "revoke") {
      if (
        !window.confirm(
          `Revoke Pro for ${label}? Their account drops back to the free plan.`
        )
      ) {
        return;
      }
    }
    if (action === "remove_admin") {
      if (
        !window.confirm(
          `Remove admin access for ${label}? They will no longer be able to open this panel.`
        )
      ) {
        return;
      }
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
        Every account, newest first. Search by email or full Account
        ID, grant or revoke Pro, and promote trusted accounts to
        admin. Owner accounts are locked — their access is permanent.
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
      {status && (
        <p className="mt-3 text-xs font-semibold text-gold-soft">{status}</p>
      )}
      <div className="mt-4 space-y-3">
        {loaded && users.length === 0 ? (
          <Card>
            <p className="text-sm text-muted">
              No accounts match that search.
            </p>
          </Card>
        ) : (
          users.map((u) => (
            <Card key={u.id} className="!p-4">
              <div className="flex flex-wrap items-center gap-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-sm font-bold text-bone">
                    {u.email ?? "Guest account"}
                  </p>
                  <p className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                    {u.is_owner && <span className={pillCls}>Owner admin</span>}
                    {!u.is_owner && u.is_admin && (
                      <span className={pillCls}>Admin</span>
                    )}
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
                </div>
                {!u.is_owner && (
                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {u.is_premium ? (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "revoke")}
                        disabled={busyId !== null}
                        className="px-4 py-2 text-xs"
                      >
                        Revoke Pro
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "grant")}
                        disabled={busyId !== null}
                        className="px-4 py-2 text-xs"
                      >
                        Grant Pro
                      </Button>
                    )}
                    {u.is_admin ? (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "remove_admin")}
                        disabled={busyId !== null}
                        className="px-4 py-2 text-xs"
                      >
                        Remove admin
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        onClick={() => void act(u, "make_admin")}
                        disabled={busyId !== null}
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
    </>
  );
}
