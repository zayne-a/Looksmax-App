"use client";

/**
 * AdminShell (2026-12-27): portal-style app shell for /admin.
 * The layout gates once (AdminGate) and this shell persists across
 * every admin navigation: sidebar, topbar search, toasts, in-app
 * confirm/prompt dialogs, phone drawer + bottom nav. Pages read the
 * session token and UI helpers from useAdmin() instead of re-gating.
 * Presentation only — every API still re-checks is_admin server-side.
 */

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { getSupabase } from "@/lib/supabase";
import { AdminActorContext, type AdminActor } from "./AdminGate";

export type { AdminActor };

interface AdminContextValue {
  token: string;
  actor: AdminActor;
  permissions: string[];
  has: (permission: string) => boolean;
  toast: (message: string, kind?: "ok" | "error") => void;
  confirm: (opts: {
    title: string;
    body?: string;
    confirmLabel?: string;
    danger?: boolean;
  }) => Promise<boolean>;
  promptText: (opts: {
    title: string;
    body?: string;
    initial?: string;
    placeholder?: string;
    confirmLabel?: string;
  }) => Promise<string | null>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function useAdmin(): AdminContextValue {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside AdminShell");
  return ctx;
}

export function useAdminToken(): string {
  return useAdmin().token;
}

interface NavItem {
  href: string;
  label: string;
  group: string;
  keywords: string;
  icon: ReactNode;
  /** Permission prefixes that reveal this item to a mod. Owner sees all. */
  perms: string[];
}

const I = {
  grid: (<><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>),
  users: (<><circle cx="9" cy="8" r="3.5" /><path d="M3 20c.6-3.2 3-5 6-5s5.4 1.8 6 5" /><path d="M16 5.5a3.5 3.5 0 0 1 0 6" /></>),
  shield: (<><path d="M12 3l7 3v5c0 5-3.5 8-7 10-3.5-2-7-5-7-10V6l7-3Z" /><path d="m9 12 2 2 4-4" /></>),
  chat: (<><path d="M21 12a8 8 0 0 1-8 8H4l2-3a8 8 0 1 1 15-5Z" /></>),
  layers: (<><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>),
  film: (<><rect x="3" y="5" width="18" height="14" rx="3" /><path d="m10 9.5 5 2.5-5 2.5v-5Z" /></>),
  ticket: (<><path d="M3 9V7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2a3 3 0 0 0 0 6v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-2a3 3 0 0 0 0-6Z" /><path d="M13 5v2M13 11v2M13 17v2" /></>),
  phone: (<><rect x="7" y="2" width="10" height="20" rx="2.5" /><path d="M11 18h2" /></>),
  pen: (<><path d="M17 3a2.8 2.8 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3Z" /></>),
  key: (<><circle cx="8" cy="15" r="4.5" /><path d="m11.2 11.8 8.3-8.3M16 7l3 3M13.5 9.5l2.5 2.5" /></>),
  gear: (<><circle cx="12" cy="12" r="3" /><path d="M19 12a7 7 0 0 0-.14-1.4l2.1-1.63-2-3.46-2.49 1a7 7 0 0 0-2.42-1.4L13.66 2h-3.32L9.95 5.11a7 7 0 0 0-2.42 1.4l-2.49-1-2 3.46L5.14 10.6A7 7 0 0 0 5 12c0 .48.05.94.14 1.4L3.04 15.03l2 3.46 2.49-1a7 7 0 0 0 2.42 1.4l.39 3.11h3.32l.39-3.11a7 7 0 0 0 2.42-1.4l2.49 1 2-3.46-2.1-1.63c.09-.46.14-.92.14-1.4Z" /></>),
};

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", group: "Command", keywords: "analytics pages domains links themes engine controls users scans", icon: I.grid, perms: ["overview.", "themes.", "settings.", "content.", "users."] },
  { href: "/admin/users", label: "Users & Pro", group: "Command", keywords: "grant revoke promote account id directory", icon: I.users, perms: ["users."] },
  { href: "/admin/portal", label: "Portal review", group: "Review", keywords: "creator verification videos approve reject", icon: I.shield, perms: ["approvals."] },
  { href: "/admin/forum", label: "Forum", group: "Review", keywords: "posts comments moderation delete", icon: I.chat, perms: ["posts."] },
  { href: "/admin/content", label: "App media", group: "Build", keywords: "media upload welcome hero funnel clips examples research", icon: I.layers, perms: ["content."] },
  { href: "/admin/blog", label: "Blog composer", group: "Build", keywords: "posts articles write publish schedule seo draft", icon: I.pen, perms: ["blogs."] },
  { href: "/admin/coupons", label: "Coupons", group: "Build", keywords: "discount codes expiry", icon: I.ticket, perms: ["settings."] },
  { href: "/admin/android", label: "Android preview", group: "System", keywords: "phone apk preview", icon: I.phone, perms: ["android."] },
  { href: "/admin/team", label: "Team access", group: "System", keywords: "mods moderators invite permissions login path sessions audit revoke", icon: I.key, perms: ["team."] },
  { href: "/admin/settings", label: "App settings", group: "System", keywords: "maintenance announcement switches trial copy", icon: I.gear, perms: ["settings."] },
];

const BOTTOM = ["/admin", "/admin/users", "/admin/portal", "/admin/content", "/admin/settings"];

function NavIcon({ children }: { children: ReactNode }) {
  return (
    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden className="shrink-0">
      {children}
    </svg>
  );
}

interface Toast { id: number; message: string; kind: "ok" | "error" }
interface DialogState {
  kind: "confirm" | "prompt";
  title: string;
  body?: string;
  confirmLabel: string;
  danger?: boolean;
  placeholder?: string;
  resolve: (value: boolean | string | null) => void;
}

export default function AdminShell({
  token,
  actor: actorProp,
  children,
}: {
  token: string;
  actor?: AdminActor;
  children: ReactNode;
}) {
  const actorFromGate = useContext(AdminActorContext);
  const actor: AdminActor = actorProp ??
    actorFromGate ?? {
      kind: token === "mod-session" ? "mod" : "owner",
      id: "",
      name: token === "mod-session" ? "Moderator" : "Owner",
      email: "",
      permissions: token === "mod-session" ? [] : ["*"],
    };
  const permissions = actor.permissions;
  const has = useCallback(
    (permission: string) =>
      actor.kind === "owner" ||
      permissions.includes("*") ||
      permissions.includes(permission),
    [actor.kind, permissions]
  );
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<DialogState | null>(null);
  const [promptValue, setPromptValue] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);
  const toastId = useRef(0);

  useEffect(() => { setDrawerOpen(false); }, [pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
      }
      if (e.key === "Escape") {
        setDrawerOpen(false);
        setDialog((d) => { d?.resolve(d.kind === "confirm" ? false : null); return null; });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const toast = useCallback((message: string, kind: "ok" | "error" = "ok") => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-3), { id, message, kind }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const confirm = useCallback<AdminContextValue["confirm"]>((opts) =>
    new Promise<boolean>((resolve) => {
      setDialog({
        kind: "confirm",
        title: opts.title,
        body: opts.body,
        confirmLabel: opts.confirmLabel ?? "Confirm",
        danger: opts.danger,
        resolve: (v) => resolve(v === true),
      });
    }), []);

  const promptText = useCallback<AdminContextValue["promptText"]>((opts) =>
    new Promise<string | null>((resolve) => {
      setPromptValue(opts.initial ?? "");
      setDialog({
        kind: "prompt",
        title: opts.title,
        body: opts.body,
        confirmLabel: opts.confirmLabel ?? "Save",
        placeholder: opts.placeholder,
        resolve: (v) => resolve(typeof v === "string" ? v : null),
      });
    }), []);

  const ctx = useMemo<AdminContextValue>(
    () => ({ token, actor, permissions, has, toast, confirm, promptText }),
    [token, actor, permissions, has, toast, confirm, promptText]
  );

  const q = query.trim().toLowerCase();
  const allowedNav =
    actor.kind === "owner" || permissions.includes("*")
      ? NAV
      : NAV.filter((n) =>
          n.perms.some((prefix) =>
            permissions.some((p) => p.startsWith(prefix))
          )
        );
  const visibleNav = q
    ? allowedNav.filter((n) => `${n.label} ${n.group} ${n.keywords}`.toLowerCase().includes(q))
    : allowedNav;
  const bottomNav = (() => {
    const quick = allowedNav.filter((n) => BOTTOM.includes(n.href));
    return quick.length > 0 ? quick : allowedNav.slice(0, 5);
  })();
  const groups = [...new Set(visibleNav.map((n) => n.group))];
  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
  const current = allowedNav.find((n) => isActive(n.href));

  const signOut = async () => {
    const ok = await confirm({
      title: "Sign out?",
      body:
        actor.kind === "mod"
          ? "You will need your team login path to come back."
          : "You will need the owner sign-in to come back.",
      confirmLabel: "Sign out",
    });
    if (!ok) return;
    if (actor.kind === "mod") {
      // Best effort: end the mod session cookie server-side.
      await fetch("/api/admin/session", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "logout" }),
      }).catch(() => null);
    } else {
      await getSupabase()?.auth.signOut();
    }
    window.location.href = "/";
  };

  const navList = (
    <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-3" aria-label="Admin">
      {groups.map((group) => (
        <div key={group}>
          <p className="mb-1 mt-4 px-3 text-[10px] font-extrabold uppercase tracking-[0.16em] text-zinc-500">{group}</p>
          {visibleNav.filter((n) => n.group === group).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => { setDrawerOpen(false); setQuery(""); }}
              className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition hover:translate-x-0.5 ${
                isActive(item.href)
                  ? "bg-[#5EEAD4]/10 text-[#5EEAD4]"
                  : "text-zinc-400 hover:bg-white/[0.04] hover:text-bone"
              }`}
            >
              <NavIcon>{item.icon}</NavIcon>
              {item.label}
            </Link>
          ))}
        </div>
      ))}
      {visibleNav.length === 0 ? (
        <p className="px-3 py-6 text-sm text-zinc-500">No section matches “{query}”.</p>
      ) : null}
    </nav>
  );

  const brand = (
    <div className="flex items-center gap-3 px-5 pb-4 pt-5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.svg" alt="" width={32} height={32} className="rounded-lg" />
      <span className="min-w-0 flex-1 leading-tight">
        <span className="block truncate font-display text-base font-extrabold tracking-tight text-bone">MewMax Admin</span>
        <span className="block text-xs font-semibold text-zinc-500">Control centre</span>
      </span>
    </div>
  );

  const ownerBlock = (
    <div className="border-t border-white/10 px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#5EEAD4]/15 font-display text-sm font-extrabold text-[#5EEAD4]">
          {(actor.name || actor.email || "M").trim().charAt(0).toUpperCase()}
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block truncate text-sm font-semibold text-bone">
            {actor.name || (actor.kind === "owner" ? "Owner" : "Moderator")}
          </span>
          <span className="block truncate text-xs text-zinc-500">
            {actor.kind === "owner"
              ? "Owner · Full access"
              : actor.email || "Moderator"}
          </span>
        </span>
        <button type="button" onClick={() => void signOut()} className="rounded-full border border-white/10 px-3 py-1.5 text-xs font-bold text-zinc-400 transition hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4]">
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <AdminContext.Provider value={ctx}>
      <div className="min-h-screen bg-[#0a0a0c] lg:grid lg:grid-cols-[264px_minmax(0,1fr)]">
        {/* Desktop sidebar, persistent like the portal shell */}
        <aside className="sticky top-0 hidden h-screen flex-col border-r border-white/10 bg-[#0d0d10] lg:flex">
          {brand}
          {navList}
          {ownerBlock}
        </aside>

        {/* Phone drawer */}
        <div className={`fixed inset-0 z-50 lg:hidden ${drawerOpen ? "" : "pointer-events-none"}`} aria-hidden={!drawerOpen}>
          <div onClick={() => setDrawerOpen(false)} className={`absolute inset-0 bg-black/60 transition-opacity duration-300 ${drawerOpen ? "opacity-100" : "opacity-0"}`} />
          <aside className={`absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-white/10 bg-[#0d0d10] shadow-2xl transition-transform duration-300 ${drawerOpen ? "translate-x-0" : "-translate-x-full"}`}>
            {brand}
            {navList}
            {ownerBlock}
          </aside>
        </div>

        <div className="min-w-0">
          <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-white/10 bg-[#0a0a0c]/95 px-4 py-3 backdrop-blur sm:px-6">
            <button type="button" onClick={() => setDrawerOpen(true)} aria-label="Open admin menu" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/10 text-bone transition hover:border-[#5EEAD4]/50 hover:text-[#5EEAD4] lg:hidden">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
            </button>
            <span className="hidden font-display text-base font-extrabold tracking-tight text-bone sm:block lg:hidden">MewMax Admin</span>
            <label className="flex min-w-0 flex-1 items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-zinc-500 transition focus-within:border-[#5EEAD4]/60 sm:max-w-md">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden className="shrink-0"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
                ref={searchRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && visibleNav[0]) {
                    router.push(visibleNav[0].href);
                    setQuery("");
                    setDrawerOpen(false);
                  }
                }}
                placeholder="Search sections…"
                aria-label="Search admin sections"
                className="min-w-0 flex-1 bg-transparent text-sm text-bone outline-none placeholder:text-zinc-500"
              />
              <kbd className="hidden shrink-0 rounded-md border border-white/15 px-1.5 py-0.5 text-[11px] font-semibold sm:block">⌘K</kbd>
            </label>
            <span className="ml-auto hidden items-center gap-2 text-[13px] font-bold text-[#5EEAD4] md:flex">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#5EEAD4]" />
              Live
            </span>
            <button
              type="button"
              onClick={() => { router.refresh(); toast("Refreshed. You kept your place."); }}
              className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-bold text-bone transition hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4]"
            >
              Refresh
            </button>
          </header>

          <main
            key={pathname}
            className={`admin-page-in mx-auto w-full px-4 pb-28 pt-6 sm:px-8 lg:pb-16 lg:pt-8 ${
              pathname === "/admin/blog" || pathname === "/admin/team"
                ? "max-w-[1440px]"
                : "max-w-6xl"
            }`}
          >
            {children}
          </main>
        </div>

        {/* Phone bottom nav */}
        <nav
          aria-label="Admin quick"
          className="fixed inset-x-0 bottom-0 z-40 grid border-t border-white/10 bg-[#0d0d10]/97 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden"
          style={{
            gridTemplateColumns: `repeat(${Math.max(1, bottomNav.length)}, minmax(0, 1fr))`,
          }}
        >
          {bottomNav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 px-1 py-2.5 text-[11px] font-bold transition ${isActive(item.href) ? "text-[#5EEAD4]" : "text-zinc-500"}`}
            >
              <NavIcon>{item.icon}</NavIcon>
              {item.label.replace(" & Pro", "").replace(" review", "").replace("App ", "").replace(" composer", "").replace(" access", "")}
            </Link>
          ))}
        </nav>

        {/* Toasts */}
        <div className="pointer-events-none fixed bottom-24 right-4 z-[70] flex w-[min(340px,calc(100vw-2rem))] flex-col gap-2 lg:bottom-6" aria-live="polite">
          {toasts.map((t) => (
            <div key={t.id} className={`admin-toast-in rounded-2xl border px-4 py-3 text-sm font-semibold shadow-2xl ${t.kind === "error" ? "border-rose-400/40 bg-[#1c0d10] text-rose-200" : "border-[#5EEAD4]/40 bg-[#0c1714] text-teal-100"}`}>
              {t.message}
            </div>
          ))}
        </div>

        {/* In-app confirm / prompt dialog */}
        {dialog ? (
          <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/70 p-4 sm:items-center" role="dialog" aria-modal="true" aria-label={dialog.title}>
            <div className="admin-toast-in w-full max-w-sm rounded-3xl border border-white/10 bg-[#111113] p-6 shadow-2xl">
              <h2 className="font-display text-xl font-extrabold text-bone">{dialog.title}</h2>
              {dialog.body ? <p className="mt-2 text-sm leading-relaxed text-zinc-400">{dialog.body}</p> : null}
              {dialog.kind === "prompt" ? (
                <input
                  autoFocus
                  value={promptValue}
                  onChange={(e) => setPromptValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") { dialog.resolve(promptValue); setDialog(null); }
                  }}
                  placeholder={dialog.placeholder}
                  className="mt-4 w-full rounded-xl border border-white/15 bg-white/[0.04] px-4 py-3 text-sm text-bone outline-none transition focus:border-[#5EEAD4]/70"
                />
              ) : null}
              <div className="mt-6 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { dialog.resolve(dialog.kind === "confirm" ? false : null); setDialog(null); }}
                  className="rounded-full border border-white/15 px-5 py-2.5 text-sm font-bold text-bone transition hover:border-[#5EEAD4]/60 hover:text-[#5EEAD4]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  autoFocus={dialog.kind === "confirm"}
                  onClick={() => { dialog.resolve(dialog.kind === "confirm" ? true : promptValue); setDialog(null); }}
                  className={`rounded-full px-5 py-2.5 text-sm font-bold transition ${dialog.danger ? "bg-rose-400 text-[#1c0d10] hover:bg-rose-300" : "bg-[#5EEAD4] text-[#04201b] hover:bg-[#99f6e4]"}`}
                >
                  {dialog.confirmLabel}
                </button>
              </div>
            </div>
          </div>
        ) : null}

        <style>{`
          @keyframes adminPageIn { from { opacity: 0; transform: translateY(8px); } }
          .admin-page-in { animation: adminPageIn .28s ease; }
          @keyframes adminToastIn { from { opacity: 0; transform: translateY(10px) scale(.98); } }
          .admin-toast-in { animation: adminToastIn .22s ease; }
          @media (prefers-reduced-motion: reduce) {
            .admin-page-in, .admin-toast-in { animation: none; }
          }
        `}</style>
        <span className="sr-only">{current ? `Current section ${current.label}` : ""}</span>
      </div>
    </AdminContext.Provider>
  );
}
