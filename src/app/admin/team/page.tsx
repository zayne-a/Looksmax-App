"use client";

/**
 * /admin/team — Team access, the ONE place the owner controls mods.
 * Invite by email, choose each mod's private login path on the main
 * domain (mewmax.xyz/<path>) and their permissions, edit or revoke
 * access, end live sessions, and read the audit trail. Owner /
 * team.manage only; everyone else gets a denied panel and no fetch.
 * Presentation only — /api/admin/team re-checks server-side.
 */

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAdmin } from "@/components/admin/AdminShell";
import { AdminCard, AdminSkeleton, Segmented } from "@/components/admin/ui";

interface Member {
  id: string;
  name: string;
  email: string;
  path: string;
  permissions: string[];
  status: string;
  createdAt: string;
  lastLoginAt: string | null;
}
interface Invite {
  id: string;
  name: string;
  email: string;
  path: string;
  permissions: string[];
  status: string;
  expiresAt: string;
  createdAt: string;
}
interface TeamSession {
  id: string;
  memberId: string;
  email: string;
  createdAt: string;
  lastSeenAt: string;
  expiresAt: string;
  ip: string;
  userAgent: string;
}
interface AuditEntry {
  id: string;
  at: string;
  actorEmail: string;
  action: string;
  target: string;
  detail: string;
}
interface CatalogItem {
  id: string;
  label: string;
  group: string;
}
interface TeamData {
  members: Member[];
  invites: Invite[];
  sessions: TeamSession[];
  audit: AuditEntry[];
  catalog: CatalogItem[];
}

const inputCls =
  "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-sm text-bone outline-none transition placeholder:text-zinc-600 focus:border-[#5EEAD4]/70";
const labelCls =
  "mb-1.5 block text-[11px] font-extrabold uppercase tracking-[0.16em] text-zinc-500";
const btnMint =
  "rounded-full bg-[#5EEAD4] px-5 py-2.5 text-sm font-extrabold text-[#04201b] transition hover:bg-[#99f6e4] disabled:cursor-not-allowed disabled:opacity-50";
const btnGhost =
  "rounded-full border border-white/15 px-4 py-2 text-[13px] font-bold text-bone transition hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4] disabled:cursor-not-allowed disabled:opacity-50";
const btnDanger =
  "rounded-full border border-rose-400/40 px-4 py-2 text-[13px] font-bold text-rose-300 transition hover:bg-rose-400/10 disabled:cursor-not-allowed disabled:opacity-50";

function fmtDate(value: string | null | undefined): string {
  if (!value) return "Never";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(d);
}

function cleanPath(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/^\/+/, "")
    .replace(/[^a-z0-9-]/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function statusBadge(status: string) {
  const s = status.toLowerCase();
  const cls =
    s === "active" || s === "accepted"
      ? "border-[#5EEAD4]/40 bg-[#5EEAD4]/10 text-[#5EEAD4]"
      : s === "pending" || s === "invited"
        ? "border-amber-300/40 bg-amber-300/10 text-amber-200"
        : "border-rose-400/40 bg-rose-400/10 text-rose-200";
  return (
    <span
      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide ${cls}`}
    >
      {status}
    </span>
  );
}

function PermissionPicker({
  catalog,
  value,
  onChange,
  idPrefix,
}: {
  catalog: CatalogItem[];
  value: string[];
  onChange: (next: string[]) => void;
  idPrefix: string;
}) {
  const groups = useMemo(() => {
    const map = new Map<string, CatalogItem[]>();
    for (const item of catalog) {
      const list = map.get(item.group) ?? [];
      list.push(item);
      map.set(item.group, list);
    }
    return [...map.entries()];
  }, [catalog]);

  const toggle = (id: string, on: boolean) =>
    onChange(on ? [...value, id] : value.filter((p) => p !== id));

  if (catalog.length === 0) {
    return (
      <p className="text-sm text-zinc-500">
        No permissions in the catalog yet. The server returned an empty list.
      </p>
    );
  }
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {groups.map(([group, items]) => {
        const allOn = items.every((i) => value.includes(i.id));
        return (
          <fieldset
            key={group}
            className="rounded-2xl border border-white/10 bg-white/[0.02] p-4"
          >
            <legend className="sr-only">{group}</legend>
            <div className="mb-3 flex items-center justify-between gap-2">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-zinc-400">
                {group}
              </p>
              <button
                type="button"
                className="text-[11px] font-bold text-[#5EEAD4] hover:underline"
                onClick={() =>
                  onChange(
                    allOn
                      ? value.filter((p) => !items.some((i) => i.id === p))
                      : [...new Set([...value, ...items.map((i) => i.id)])]
                  )
                }
              >
                {allOn ? "Clear" : "All"}
              </button>
            </div>
            <div className="flex flex-col gap-2">
              {items.map((item) => {
                const checked = value.includes(item.id);
                return (
                  <label
                    key={item.id}
                    htmlFor={`${idPrefix}-${item.id}`}
                    className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3 py-2 transition ${
                      checked
                        ? "border-[#5EEAD4]/50 bg-[#5EEAD4]/[0.07]"
                        : "border-white/[0.07] hover:border-white/20"
                    }`}
                  >
                    <input
                      id={`${idPrefix}-${item.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => toggle(item.id, e.target.checked)}
                      className="mt-0.5 h-4 w-4 shrink-0 accent-[#5EEAD4]"
                    />
                    <span className="min-w-0 leading-tight">
                      <span className="block text-sm font-semibold text-bone">
                        {item.label}
                      </span>
                      <span className="block font-mono text-[11px] text-zinc-500">
                        {item.id}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
        );
      })}
    </div>
  );
}

export default function TeamAccessPage() {
  const { token, actor, has, toast, confirm } = useAdmin();
  const allowed = actor.kind === "owner" || has("team.manage");

  const [data, setData] = useState<TeamData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [tab, setTab] = useState<"people" | "sessions" | "audit">("people");
  const [query, setQuery] = useState("");

  // Invite form
  const [invName, setInvName] = useState("");
  const [invEmail, setInvEmail] = useState("");
  const [invPath, setInvPath] = useState("");
  const [invPerms, setInvPerms] = useState<string[]>([]);

  // Selected member editor
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPath, setEditPath] = useState("");
  const [editPerms, setEditPerms] = useState<string[]>([]);

  const load = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/team", {
        credentials: "same-origin",
        headers: { Authorization: `Bearer ${token}` },
      });
      const json = (await res.json().catch(() => ({}))) as Partial<TeamData> & {
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Could not load team access.");
        return;
      }
      setError(null);
      setData({
        members: json.members ?? [],
        invites: json.invites ?? [],
        sessions: json.sessions ?? [],
        audit: json.audit ?? [],
        catalog: json.catalog ?? [],
      });
    } catch {
      setError("Network error. Could not load team access.");
    }
  }, [token]);

  useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);

  const act = useCallback(
    async (
      key: string,
      body: Record<string, unknown>,
      success: string
    ): Promise<Record<string, unknown> | null> => {
      setBusy(key);
      setError(null);
      try {
        const res = await fetch("/api/admin/team", {
          method: "POST",
          credentials: "same-origin",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify(body),
        });
        const json = (await res.json().catch(() => ({}))) as Record<
          string,
          unknown
        > & { error?: string };
        if (!res.ok) {
          const message = json.error ?? "Something went wrong.";
          setError(message);
          toast(message, "error");
          return null;
        }
        if (success) toast(success);
        await load();
        return json;
      } catch {
        setError("Network error. Try again.");
        toast("Network error. Try again.", "error");
        return null;
      } finally {
        setBusy(null);
      }
    },
    [token, load, toast]
  );

  const selected = data?.members.find((m) => m.id === selectedId) ?? null;

  const selectMember = (member: Member) => {
    setSelectedId(member.id);
    setEditName(member.name);
    setEditPath(member.path);
    setEditPerms([...member.permissions]);
  };

  // Keep the editor in sync after a reload only when selection changes
  // to a member we have not loaded into the form yet.
  useEffect(() => {
    if (selectedId && data && !data.members.some((m) => m.id === selectedId)) {
      setSelectedId(null);
    }
  }, [data, selectedId]);

  if (!allowed) {
    return (
      <div className="mx-auto max-w-2xl">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#5EEAD4]">
          Admin
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold text-bone">
          Team access
        </h1>
        <AdminCard className="mt-6">
          <h2 className="font-display text-lg font-extrabold text-bone">
            Owner only
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-zinc-400">
            Team access is controlled by the owner. Your account does not have
            the <span className="font-mono text-zinc-200">team.manage</span>{" "}
            permission, so invites, permissions and sessions are not shown
            here. Ask the owner if you need a change to your access.
          </p>
        </AdminCard>
      </div>
    );
  }

  if (!data && !error) {
    return (
      <div role="status" aria-label="Loading Team access">
        <div className="mb-8 flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" width={40} height={40} className="animate-pulse rounded-xl" />
          <span className="leading-tight">
            <span className="block font-display text-xl font-extrabold tracking-tight text-bone">MewMax</span>
            <span className="block text-sm font-semibold text-zinc-500">Loading Team access…</span>
          </span>
        </div>
        <AdminSkeleton rows={4} />
      </div>
    );
  }

  const members = data?.members ?? [];
  const invites = data?.invites ?? [];
  const sessions = data?.sessions ?? [];
  const audit = data?.audit ?? [];
  const catalog = data?.catalog ?? [];
  const activeMembers = members.filter(
    (m) => m.status.toLowerCase() === "active"
  ).length;
  const pendingInvites = invites.filter((i) =>
    ["pending", "invited"].includes(i.status.toLowerCase())
  ).length;

  const q = query.trim().toLowerCase();
  const shownMembers = q
    ? members.filter((m) =>
        `${m.name} ${m.email} ${m.path}`.toLowerCase().includes(q)
      )
    : members;
  const shownInvites = q
    ? invites.filter((i) =>
        `${i.name} ${i.email} ${i.path}`.toLowerCase().includes(q)
      )
    : invites;

  const invite = async () => {
    const path = cleanPath(invPath);
    if (!invName.trim() || !invEmail.trim() || !path) {
      toast("Name, email and login path are all required.", "error");
      return;
    }
    if (invPerms.length === 0) {
      toast("Pick at least one permission for this mod.", "error");
      return;
    }
    const result = await act(
      "invite",
      {
        action: "invite",
        name: invName.trim(),
        email: invEmail.trim(),
        path,
        permissions: invPerms,
      },
      ""
    );
    if (result) {
      const email = result.email as { sent?: boolean; error?: string } | undefined;
      if (email?.sent)
        toast(
          `Invite emailed to ${invEmail.trim()} with the door mewmax.xyz/${path}, their access and the steps.`
        );
      else
        toast(
          `Invite saved, but the email did not send${email?.error ? `: ${email.error}` : "."} Share mewmax.xyz/${path} yourself or resend below.`,
          "error"
        );
    }
    if (result) {
      setInvName("");
      setInvEmail("");
      setInvPath("");
      setInvPerms([]);
    }
  };

  const saveMember = async () => {
    if (!selected) return;
    const path = cleanPath(editPath);
    if (!editName.trim() || !path) {
      toast("Name and login path are required.", "error");
      return;
    }
    await act(
      "update",
      {
        action: "update",
        memberId: selected.id,
        name: editName.trim(),
        path,
        permissions: editPerms,
      },
      `${editName.trim()} updated. Login path is mewmax.xyz/${path}.`
    );
  };

  const revoke = async (member: Member) => {
    const ok = await confirm({
      title: `Revoke ${member.name}?`,
      body: `${member.email} loses access immediately and their login path mewmax.xyz/${member.path} stops working.`,
      confirmLabel: "Revoke access",
      danger: true,
    });
    if (!ok) return;
    if (
      await act(
        `revoke-${member.id}`,
        { action: "revoke", memberId: member.id },
        `${member.name} revoked.`
      )
    ) {
      if (selectedId === member.id) setSelectedId(null);
    }
  };

  const endSessions = async (member: Member) => {
    const ok = await confirm({
      title: `End sessions for ${member.name}?`,
      body: "They are signed out everywhere and must sign in again at their login path. Their access and permissions stay.",
      confirmLabel: "End sessions",
      danger: true,
    });
    if (!ok) return;
    await act(
      `sessions-${member.id}`,
      { action: "endSessions", memberId: member.id },
      `Sessions ended for ${member.name}.`
    );
  };

  const restore = async (member: Member) => {
    await act(
      `restore-${member.id}`,
      { action: "restore", memberId: member.id },
      `${member.name} restored. They sign in again with a fresh code.`
    );
  };

  const resendInvite = async (inviteRow: Invite) => {
    const result = await act(
      `resend-${inviteRow.id}`,
      { action: "resendInvite", inviteId: inviteRow.id },
      ""
    );
    if (!result) return;
    const email = result.email as { sent?: boolean; error?: string } | undefined;
    if (email?.sent)
      toast(`Invite email resent to ${inviteRow.email}.`);
    else
      toast(
        `Email did not send${email?.error ? `: ${email.error}` : "."}`,
        "error"
      );
  };

  const cancelInvite = async (inviteRow: Invite) => {
    const ok = await confirm({
      title: `Cancel invite for ${inviteRow.name}?`,
      body: `The invite to ${inviteRow.email} for mewmax.xyz/${inviteRow.path} stops working.`,
      confirmLabel: "Cancel invite",
      danger: true,
    });
    if (!ok) return;
    await act(
      `cancel-${inviteRow.id}`,
      { action: "cancelInvite", inviteId: inviteRow.id },
      "Invite cancelled."
    );
  };

  const copyPath = async (path: string) => {
    try {
      await navigator.clipboard.writeText(`https://mewmax.xyz/${path}`);
      toast(`Copied mewmax.xyz/${path}.`);
    } catch {
      toast(`Login path: mewmax.xyz/${path}`);
    }
  };

  const stats = [
    { label: "Active mods", value: activeMembers },
    { label: "Pending invites", value: pendingInvites },
    { label: "Live sessions", value: sessions.length },
    { label: "Audit events", value: audit.length },
  ];

  return (
    <div>
      <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#5EEAD4]">
        Admin · System
      </p>
      <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-bone sm:text-4xl">
            Team access
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-zinc-400">
            Full control in one place. Each mod signs in at their own path on
            the main domain, like{" "}
            <span className="font-mono text-zinc-200">mewmax.xyz/admin-v1</span>,
            then uses this same dashboard filtered to the permissions you give
            them. You stay on the owner admin.
          </p>
        </div>
        <button type="button" className={btnGhost} onClick={() => void load()}>
          Refresh
        </button>
      </div>

      {error ? (
        <p
          role="alert"
          className="mt-5 rounded-2xl border border-rose-400/40 bg-rose-400/10 px-4 py-3 text-sm font-semibold text-rose-200"
        >
          {error}
        </p>
      ) : null}

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-3xl border border-white/10 bg-white/[0.03] p-5"
          >
            <p className="font-display text-3xl font-extrabold text-bone">
              {stat.value}
            </p>
            <p className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.16em] text-zinc-500">
              {stat.label}
            </p>
          </div>
        ))}
      </div>

      {/* Invite */}
      <AdminCard className="mt-6">
        <h2 className="font-display text-xl font-extrabold text-bone">
          Invite a mod
        </h2>
        <p className="mt-1 text-sm text-zinc-400">
          They get an invite for the email below and sign in only at the path
          you choose. Change the path any time to cut off an old link.
        </p>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <div>
            <label className={labelCls} htmlFor="invite-name">
              Name
            </label>
            <input
              id="invite-name"
              className={inputCls}
              placeholder="Mod name"
              value={invName}
              onChange={(e) => setInvName(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="invite-email">
              Email
            </label>
            <input
              id="invite-email"
              type="email"
              className={inputCls}
              placeholder="mod@example.com"
              value={invEmail}
              onChange={(e) => setInvEmail(e.target.value)}
            />
          </div>
          <div>
            <label className={labelCls} htmlFor="invite-path">
              Login path
            </label>
            <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] transition focus-within:border-[#5EEAD4]/70">
              <span className="shrink-0 border-r border-white/10 px-3 py-2.5 font-mono text-[13px] text-zinc-500">
                mewmax.xyz/
              </span>
              <input
                id="invite-path"
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm text-bone outline-none placeholder:text-zinc-600"
                placeholder="admin-v1"
                value={invPath}
                onChange={(e) => setInvPath(e.target.value)}
                onBlur={() => setInvPath(cleanPath(invPath))}
              />
            </div>
            <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
              Signs in at mewmax.xyz/{cleanPath(invPath) || "…"}
            </p>
          </div>
        </div>
        <p className={`${labelCls} mt-6`}>
          Permissions · {invPerms.length} selected
        </p>
        <PermissionPicker
          catalog={catalog}
          value={invPerms}
          onChange={setInvPerms}
          idPrefix="invite"
        />
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            className={btnMint}
            disabled={busy !== null}
            onClick={() => void invite()}
          >
            {busy === "invite" ? "Sending invite…" : "Send invite"}
          </button>
          <p className="text-[13px] text-zinc-500">
            No permission means no section. Give the smallest set that does the
            job.
          </p>
        </div>
      </AdminCard>

      {/* People / sessions / audit */}
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "people", label: `People (${members.length + invites.length})` },
            { value: "sessions", label: `Sessions (${sessions.length})` },
            { value: "audit", label: `Audit (${audit.length})` },
          ]}
        />
        {tab === "people" ? (
          <input
            className={`${inputCls} max-w-xs`}
            placeholder="Search name, email or path…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search team"
          />
        ) : null}
      </div>

      {tab === "people" ? (
        <>
          <AdminCard className="mt-4 overflow-x-auto p-0 sm:p-0">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                  <th className="px-5 py-4 font-extrabold">Person</th>
                  <th className="px-5 py-4 font-extrabold">Login path</th>
                  <th className="px-5 py-4 font-extrabold">Permissions</th>
                  <th className="px-5 py-4 font-extrabold">Status</th>
                  <th className="px-5 py-4 font-extrabold">Last login / expiry</th>
                  <th className="px-5 py-4 text-right font-extrabold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shownMembers.map((member) => (
                  <tr
                    key={member.id}
                    className={`border-b border-white/[0.06] transition hover:bg-white/[0.02] ${
                      selectedId === member.id ? "bg-[#5EEAD4]/[0.05]" : ""
                    }`}
                  >
                    <td className="px-5 py-4">
                      <p className="font-bold text-bone">{member.name}</p>
                      <p className="text-[13px] text-zinc-500">{member.email}</p>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => void copyPath(member.path)}
                        title="Copy login link"
                        className="font-mono text-[13px] text-[#5EEAD4] hover:underline"
                      >
                        mewmax.xyz/{member.path}
                      </button>
                    </td>
                    <td className="max-w-[260px] px-5 py-4">
                      <span className="font-bold text-bone">
                        {member.permissions.length}
                      </span>{" "}
                      <span className="text-[12px] text-zinc-500">
                        {member.permissions.slice(0, 3).join(", ")}
                        {member.permissions.length > 3
                          ? ` +${member.permissions.length - 3} more`
                          : ""}
                      </span>
                    </td>
                    <td className="px-5 py-4">{statusBadge(member.status)}</td>
                    <td className="px-5 py-4 text-zinc-400">
                      {fmtDate(member.lastLoginAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          className={btnGhost}
                          onClick={() => selectMember(member)}
                        >
                          Edit
                        </button>
                        {member.status === "revoked" ? (
                          <button
                            type="button"
                            className={btnMint}
                            disabled={busy !== null}
                            onClick={() => void restore(member)}
                          >
                            Restore
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              className={btnGhost}
                              disabled={busy !== null}
                              onClick={() => void endSessions(member)}
                            >
                              End sessions
                            </button>
                            <button
                              type="button"
                              className={btnDanger}
                              disabled={busy !== null}
                              onClick={() => void revoke(member)}
                            >
                              Revoke
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {shownInvites.map((inviteRow) => (
                  <tr
                    key={inviteRow.id}
                    className="border-b border-white/[0.06] transition hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-bold text-bone">
                        {inviteRow.name}{" "}
                        <span className="text-[11px] font-extrabold uppercase tracking-wide text-amber-200">
                          Invite
                        </span>
                      </p>
                      <p className="text-[13px] text-zinc-500">
                        {inviteRow.email}
                      </p>
                    </td>
                    <td className="px-5 py-4">
                      <button
                        type="button"
                        onClick={() => void copyPath(inviteRow.path)}
                        title="Copy login link"
                        className="font-mono text-[13px] text-[#5EEAD4] hover:underline"
                      >
                        mewmax.xyz/{inviteRow.path}
                      </button>
                    </td>
                    <td className="max-w-[260px] px-5 py-4">
                      <span className="font-bold text-bone">
                        {inviteRow.permissions.length}
                      </span>{" "}
                      <span className="text-[12px] text-zinc-500">
                        {inviteRow.permissions.slice(0, 3).join(", ")}
                        {inviteRow.permissions.length > 3
                          ? ` +${inviteRow.permissions.length - 3} more`
                          : ""}
                      </span>
                    </td>
                    <td className="px-5 py-4">{statusBadge(inviteRow.status)}</td>
                    <td className="px-5 py-4 text-zinc-400">
                      Expires {fmtDate(inviteRow.expiresAt)}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        {inviteRow.status === "pending" ? (
                          <button
                            type="button"
                            className={btnGhost}
                            disabled={busy !== null}
                            onClick={() => void resendInvite(inviteRow)}
                          >
                            {busy === `resend-${inviteRow.id}`
                              ? "Sending…"
                              : "Resend email"}
                          </button>
                        ) : null}
                        <button
                          type="button"
                          className={btnDanger}
                          disabled={busy !== null}
                          onClick={() => void cancelInvite(inviteRow)}
                        >
                          Cancel invite
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {shownMembers.length === 0 && shownInvites.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-10 text-center text-zinc-500">
                      {q
                        ? "Nobody matches that search."
                        : "No mods yet. Send the first invite above."}
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </AdminCard>

          {selected ? (
            <AdminCard className="mt-6 border-[#5EEAD4]/30">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-extrabold text-bone">
                    Edit {selected.name}
                  </h2>
                  <p className="mt-1 text-sm text-zinc-400">
                    {selected.email} · joined {fmtDate(selected.createdAt)} ·
                    last login {fmtDate(selected.lastLoginAt)}
                  </p>
                </div>
                {statusBadge(selected.status)}
              </div>
              <div className="mt-5 grid gap-4 md:grid-cols-2">
                <div>
                  <label className={labelCls} htmlFor="edit-name">
                    Name
                  </label>
                  <input
                    id="edit-name"
                    className={inputCls}
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelCls} htmlFor="edit-path">
                    Login path
                  </label>
                  <div className="flex items-center overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] transition focus-within:border-[#5EEAD4]/70">
                    <span className="shrink-0 border-r border-white/10 px-3 py-2.5 font-mono text-[13px] text-zinc-500">
                      mewmax.xyz/
                    </span>
                    <input
                      id="edit-path"
                      className="min-w-0 flex-1 bg-transparent px-3 py-2.5 font-mono text-sm text-bone outline-none"
                      value={editPath}
                      onChange={(e) => setEditPath(e.target.value)}
                      onBlur={() => setEditPath(cleanPath(editPath))}
                    />
                  </div>
                  <p className="mt-1.5 font-mono text-[11px] text-zinc-500">
                    Signs in at mewmax.xyz/{cleanPath(editPath) || "…"}
                  </p>
                </div>
              </div>
              <p className={`${labelCls} mt-6`}>
                Permissions · {editPerms.length} selected
              </p>
              <PermissionPicker
                catalog={catalog}
                value={editPerms}
                onChange={setEditPerms}
                idPrefix="edit"
              />
              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  className={btnMint}
                  disabled={busy !== null}
                  onClick={() => void saveMember()}
                >
                  {busy === "update" ? "Saving…" : "Save changes"}
                </button>
                <button
                  type="button"
                  className={btnGhost}
                  disabled={busy !== null}
                  onClick={() => void endSessions(selected)}
                >
                  End all sessions
                </button>
                {selected.status === "revoked" ? (
                  <button
                    type="button"
                    className={btnMint}
                    disabled={busy !== null}
                    onClick={() => void restore(selected)}
                  >
                    Restore access
                  </button>
                ) : (
                  <button
                    type="button"
                    className={btnDanger}
                    disabled={busy !== null}
                    onClick={() => void revoke(selected)}
                  >
                    Revoke access
                  </button>
                )}
                <button
                  type="button"
                  className={btnGhost}
                  onClick={() => setSelectedId(null)}
                >
                  Close editor
                </button>
              </div>
            </AdminCard>
          ) : (
            <p className="mt-4 text-sm text-zinc-500">
              Pick Edit on a mod to change their name, login path or
              permissions here.
            </p>
          )}
        </>
      ) : null}

      {tab === "sessions" ? (
        <AdminCard className="mt-4 overflow-x-auto p-0 sm:p-0">
          <table className="w-full min-w-[880px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-[11px] uppercase tracking-[0.14em] text-zinc-500">
                <th className="px-5 py-4 font-extrabold">Mod</th>
                <th className="px-5 py-4 font-extrabold">IP</th>
                <th className="px-5 py-4 font-extrabold">Device</th>
                <th className="px-5 py-4 font-extrabold">Signed in</th>
                <th className="px-5 py-4 font-extrabold">Last seen</th>
                <th className="px-5 py-4 font-extrabold">Expires</th>
                <th className="px-5 py-4 text-right font-extrabold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {sessions.map((session) => {
                const member = members.find((m) => m.id === session.memberId);
                return (
                  <tr
                    key={session.id}
                    className="border-b border-white/[0.06] hover:bg-white/[0.02]"
                  >
                    <td className="px-5 py-4">
                      <p className="font-bold text-bone">
                        {member?.name ?? session.email}
                      </p>
                      <p className="text-[13px] text-zinc-500">{session.email}</p>
                    </td>
                    <td className="px-5 py-4 font-mono text-[13px] text-zinc-400">
                      {session.ip || "Unknown"}
                    </td>
                    <td
                      className="max-w-[240px] truncate px-5 py-4 text-[13px] text-zinc-500"
                      title={session.userAgent}
                    >
                      {session.userAgent || "Unknown device"}
                    </td>
                    <td className="px-5 py-4 text-zinc-400">
                      {fmtDate(session.createdAt)}
                    </td>
                    <td className="px-5 py-4 text-zinc-400">
                      {fmtDate(session.lastSeenAt)}
                    </td>
                    <td className="px-5 py-4 text-zinc-400">
                      {fmtDate(session.expiresAt)}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {member ? (
                        <button
                          type="button"
                          className={btnDanger}
                          disabled={busy !== null}
                          onClick={() => void endSessions(member)}
                        >
                          End sessions
                        </button>
                      ) : (
                        <span className="text-[13px] text-zinc-600">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {sessions.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-10 text-center text-zinc-500">
                    No live mod sessions right now.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </AdminCard>
      ) : null}

      {tab === "audit" ? (
        <AdminCard className="mt-4 p-0 sm:p-0">
          <ul className="divide-y divide-white/[0.06]">
            {audit.map((entry) => (
              <li key={entry.id} className="px-5 py-4">
                <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                  <span className="font-mono text-[13px] font-bold text-[#5EEAD4]">
                    {entry.action}
                  </span>
                  <span className="text-sm font-semibold text-bone">
                    {entry.target}
                  </span>
                  <span className="ml-auto text-[13px] text-zinc-500">
                    {fmtDate(entry.at)} IST
                  </span>
                </div>
                <p className="mt-1 text-sm text-zinc-400">{entry.detail}</p>
                <p className="mt-0.5 text-[13px] text-zinc-600">
                  by {entry.actorEmail}
                </p>
              </li>
            ))}
            {audit.length === 0 ? (
              <li className="px-5 py-10 text-center text-zinc-500">
                No audit events yet. Invites, edits, revokes and sign-ins land
                here.
              </li>
            ) : null}
          </ul>
        </AdminCard>
      ) : null}
    </div>
  );
}
