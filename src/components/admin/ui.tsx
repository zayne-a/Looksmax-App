"use client";

/**
 * Shared admin UI kit (2026-12-27), portal language: skeletons,
 * cards, sticky dirty save bar, segmented filters. Pages keep their
 * own data logic; this only standardises presentation and feedback.
 */

import type { ReactNode } from "react";

export function AdminSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-label="Loading" className="animate-pulse">
      <div className="h-4 w-32 rounded-full bg-white/10" />
      <div className="mt-4 h-9 w-72 max-w-full rounded-xl bg-white/10" />
      <div className="mt-3 h-4 w-full max-w-xl rounded-full bg-white/[0.07]" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        {Array.from({ length: rows }).map((_, i) => (
          <div key={i} className="rounded-3xl border border-white/10 bg-white/[0.03] p-5">
            <div className="h-4 w-1/3 rounded-full bg-white/10" />
            <div className="mt-4 h-8 w-1/2 rounded-xl bg-white/10" />
            <div className="mt-4 h-3 w-full rounded-full bg-white/[0.07]" />
            <div className="mt-2 h-3 w-2/3 rounded-full bg-white/[0.07]" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AdminCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-3xl border border-white/10 bg-white/[0.03] p-5 transition hover:border-white/20 sm:p-6 ${className}`}>
      {children}
    </section>
  );
}

export function SaveBar({
  dirty,
  busy,
  label = "Unsaved changes",
  onSave,
  onDiscard,
}: {
  dirty: boolean;
  busy?: boolean;
  label?: string;
  onSave: () => void;
  onDiscard?: () => void;
}) {
  if (!dirty) return null;
  return (
    <div className="sticky bottom-24 z-30 mt-6 flex flex-wrap items-center gap-3 rounded-2xl border border-[#5EEAD4]/40 bg-[#0c1714]/97 px-4 py-3 shadow-2xl backdrop-blur lg:bottom-6">
      <span className="flex items-center gap-2 text-sm font-bold text-teal-100">
        <span className="h-2 w-2 animate-pulse rounded-full bg-[#5EEAD4]" />
        {label}
      </span>
      <span className="ml-auto flex gap-2">
        {onDiscard ? (
          <button type="button" onClick={onDiscard} disabled={busy} className="rounded-full border border-white/15 px-4 py-2 text-sm font-bold text-bone transition hover:border-[#5EEAD4]/60 disabled:opacity-50">
            Discard
          </button>
        ) : null}
        <button type="button" onClick={onSave} disabled={busy} className="rounded-full bg-[#5EEAD4] px-5 py-2 text-sm font-extrabold text-[#04201b] transition hover:bg-[#99f6e4] disabled:opacity-50">
          {busy ? "Saving…" : "Save changes"}
        </button>
      </span>
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <div className="inline-flex flex-wrap gap-1 rounded-full border border-white/10 bg-white/[0.04] p-1" role="tablist">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="tab"
          aria-selected={value === o.value}
          onClick={() => onChange(o.value)}
          className={`rounded-full px-4 py-2 text-sm font-bold transition ${value === o.value ? "bg-[#5EEAD4] text-[#04201b]" : "text-zinc-400 hover:text-bone"}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
