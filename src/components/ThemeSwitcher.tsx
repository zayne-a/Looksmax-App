"use client";

import { useEffect, useState } from "react";
import { THEME_PRESETS, themeById, type ThemeId } from "@/lib/themes";

/**
 * Visitor theme switcher (Zayne, 2026-12-27): App | Warm Mint |
 * Studio in the header, separate from the light/dark toggle.
 * Choice persists per visitor and overrides the admin preset;
 * switching back to App always works. Picking Studio lands in
 * its approved ivory light look first; the sun/moon toggle then
 * flips Studio dark and back like every theme.
 */
export const VISITOR_THEME_KEY = "mewmax-visitor-theme";
export const VISITOR_THEME_EVENT = "mewmax-visitor-theme-change";

const LABELS: Record<ThemeId, string> = {
  "app-dark": "App",
  "warm-mint": "Warm Mint",
  studio: "Studio",
};

export function applyVisitorTheme(id: ThemeId) {
  const preset = themeById(id);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(preset.vars)) root.style.setProperty(k, v);
  root.dataset.siteTheme = preset.id;
  root.dataset.themeApplied = "1";
  try {
    localStorage.setItem(VISITOR_THEME_KEY, preset.id);
    localStorage.setItem("mewmax-theme-vars", JSON.stringify(preset.vars));
    localStorage.setItem("mewmax-theme-preset", preset.id);
  } catch { /* private mode */ }
  window.dispatchEvent(new Event(VISITOR_THEME_EVENT));
}

export default function ThemeSwitcher({ className = "" }: { className?: string }) {
  const [active, setActive] = useState<ThemeId>("app-dark");

  useEffect(() => {
    function sync() {
      const current = document.documentElement.dataset.siteTheme;
      setActive(themeById(current).id);
    }
    sync();
    window.addEventListener(VISITOR_THEME_EVENT, sync);
    window.addEventListener("mewmax-theme-config", sync);
    return () => {
      window.removeEventListener(VISITOR_THEME_EVENT, sync);
      window.removeEventListener("mewmax-theme-config", sync);
    };
  }, []);

  function pick(id: ThemeId) {
    applyVisitorTheme(id);
    setActive(id);
    if (id === "studio") {
      document.body.classList.add("light");
      try { localStorage.setItem("mewmax-site-theme", "light"); } catch { /* private mode */ }
      window.dispatchEvent(new Event("mewmax-theme-config"));
    }
  }

  return (
    <div
      role="group"
      aria-label="Website theme"
      className={`items-center gap-0.5 rounded-full border border-white/15 bg-ink-2 p-[3px] ${className}`}
    >
      {THEME_PRESETS.map((t) => (
        <button
          key={t.id}
          type="button"
          onClick={() => pick(t.id)}
          aria-pressed={active === t.id}
          className={`whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-semibold transition ${
            active === t.id ? "bg-bone text-ink" : "text-muted hover:text-bone"
          }`}
        >
          {LABELS[t.id]}
        </button>
      ))}
    </div>
  );
}
