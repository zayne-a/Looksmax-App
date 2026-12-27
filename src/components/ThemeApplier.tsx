"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { isThemeId, themeById } from "@/lib/themes";
import { VISITOR_THEME_KEY } from "@/components/ThemeSwitcher";

/**
 * Applies the admin-chosen complete website theme (2026-12-26).
 * Static HTML stays baked; the theme identity lands on
 * html[data-site-theme] for themes.css layout rules and colour
 * tokens swap from /api/theme. localStorage paints repeat visits
 * instantly. Admin and /kv2 keep their own design.
 *
 * Preview isolation: ?preview=<theme-id> renders that theme for
 * this tab only. It never writes config and never persists to
 * localStorage, so closing the tab returns the live theme.
 */
const KEY = "mewmax-theme-vars";
const PRESET_KEY = "mewmax-theme-preset";
const THEME_IDS = ["app-dark", "warm-mint", "studio"];

function apply(preset: string, vars: Record<string, string>) {
  const root = document.documentElement;
  for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  root.dataset.siteTheme = THEME_IDS.includes(preset) ? preset : "app-dark";
  root.dataset.themeApplied = "1";
}

function clear() {
  const root = document.documentElement;
  if (!root.dataset.themeApplied) return;
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Record<string, string>;
    for (const k of Object.keys(saved)) root.style.removeProperty(k);
  } catch { /* nothing to clear */ }
  delete root.dataset.themeApplied;
  delete root.dataset.siteTheme;
}

function applyPrimary(cfg: { primary?: string; toggleEnabled?: boolean }) {
  const primary = cfg.primary === "light" ? "light" : "dark";
  const toggleEnabled = cfg.toggleEnabled !== false;
  try {
    localStorage.setItem("mewmax-theme-config", JSON.stringify({ primary, toggleEnabled }));
  } catch { /* private mode */ }
  let visitor: string | null = null;
  try { visitor = localStorage.getItem("mewmax-site-theme"); } catch { /* ignore */ }
  const effective = toggleEnabled && (visitor === "light" || visitor === "dark") ? visitor : primary;
  document.body.classList.toggle("light", effective === "light");
  window.dispatchEvent(new Event("mewmax-theme-config"));
}

let themeFetchedAt = 0;
export default function ThemeApplier() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname?.startsWith("/admin") || pathname?.startsWith("/kv2")) {
      clear();
      return;
    }
    const preview = new URLSearchParams(window.location.search).get("preview");
    const previewing = preview !== null && THEME_IDS.includes(preview);
    if (!previewing) {
      try {
        const cached = JSON.parse(localStorage.getItem("mewmax-theme-config") || "null");
        if (cached) applyPrimary(cached);
      } catch { /* default primary stands */ }
      // Fetch once per session, revalidate at most every 5 minutes.
      if (Date.now() - themeFetchedAt < 300_000) return;
      themeFetchedAt = Date.now();
    }
    let live = true;
    const url = previewing ? `/api/theme?preview=${preview}` : "/api/theme";
    fetch(url, { priority: "low" } as RequestInit)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { preset?: string; vars?: Record<string, string>; primary?: string; toggleEnabled?: boolean } | null) => {
        if (!live || !json?.vars || !json.preset) return;
        // A visitor header choice (App | Warm Mint | Studio) wins
        // over the admin preset until they switch again.
        let visitor: string | null = null;
        if (!previewing) {
          try { visitor = localStorage.getItem(VISITOR_THEME_KEY); } catch { /* ignore */ }
        }
        if (isThemeId(visitor)) {
          const preset = themeById(visitor);
          apply(preset.id, preset.vars);
        } else {
          apply(json.preset, json.vars);
        }
        if (!previewing) {
          applyPrimary(json);
          if (!isThemeId(visitor)) {
            try {
              localStorage.setItem(KEY, JSON.stringify(json.vars));
              localStorage.setItem(PRESET_KEY, json.preset);
            } catch { /* private mode */ }
          }
        }
        window.dispatchEvent(new Event("mewmax-theme-config"));
      })
      .catch(() => { /* default theme stands */ });
    return () => { live = false; };
  }, [pathname]);
  return null;
}
