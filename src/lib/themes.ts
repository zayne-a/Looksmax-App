/**
 * Website theme presets (Zayne, 2026-12-25). Shopify-style preset
 * switching: admin picks a preset, public site re-skins through CSS
 * variables. Adding a future theme = adding one preset definition
 * here, nothing else. "warm-mint" is the current production look,
 * preserved exactly as default.
 */
export interface ThemePreset {
  id: string;
  name: string;
  mood: string;
  vars: Record<string, string>;
}

const base = {
  "--theme-radius": "24px",
  "--theme-density": "1",
};

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "app-dark",
    name: "App Theme",
    mood: "Primary MewMax look. Dark green black, mint, coral and yellow.",
    vars: {
      ...base,
      "--color-ink": "#06110d", "--color-ink-2": "#0c1d15",
      "--color-ink-3": "#12291d", "--color-ink-4": "#1d3a2b",
      "--color-gold": "#5ee8b0", "--color-gold-soft": "#b9f5d0",
      "--color-gold-deep": "#1d7a4d", "--color-bone": "#f2fff7",
      "--color-muted": "#a9c2b3",
      "--font-display": "var(--font-inter), system-ui, sans-serif",
    },
  },
  {
    id: "warm-mint",
    name: "Warm Mint",
    mood: "Original MewMax look. Warm ink, mint accent, editorial serif.",
    vars: {
      ...base,
      "--color-ink": "#16130f", "--color-ink-2": "#1d1914",
      "--color-ink-3": "#262019", "--color-ink-4": "#322a20",
      "--color-gold": "#74b89b", "--color-gold-soft": "#a8d8c2",
      "--color-gold-deep": "#5da88c", "--color-bone": "#f3ede2",
      "--color-muted": "#b3a894",
      "--font-display": "var(--font-archivo), Georgia, serif",
    },
  },
  {
    id: "obsidian-mint",
    name: "Obsidian Mint",
    mood: "Near-black, electric mint, sharper corners. App energy.",
    vars: {
      ...base, "--theme-radius": "14px",
      "--color-ink": "#050607", "--color-ink-2": "#0b0e10",
      "--color-ink-3": "#12181b", "--color-ink-4": "#1b2428",
      "--color-gold": "#2dd4bf", "--color-gold-soft": "#99f6e4",
      "--color-gold-deep": "#14b8a6", "--color-bone": "#f4f7f5",
      "--color-muted": "#93a5a0",
      "--font-display": "var(--font-inter), system-ui, sans-serif",
    },
  },
  {
    id: "royal-gold",
    name: "Royal Gold",
    mood: "Black and champagne gold. Premium, masculine, expensive.",
    vars: {
      ...base, "--theme-radius": "18px",
      "--color-ink": "#0d0b07", "--color-ink-2": "#15110a",
      "--color-ink-3": "#1f190f", "--color-ink-4": "#2c2314",
      "--color-gold": "#d4af37", "--color-gold-soft": "#f0d98c",
      "--color-gold-deep": "#b8912a", "--color-bone": "#f7f0dd",
      "--color-muted": "#b8a888",
      "--font-display": "var(--font-archivo), Georgia, serif",
    },
  },
  {
    id: "ice-blue",
    name: "Ice Blue",
    mood: "Cold navy, ice accent, clean and clinical.",
    vars: {
      ...base, "--theme-radius": "16px",
      "--color-ink": "#070d16", "--color-ink-2": "#0c1522",
      "--color-ink-3": "#122033", "--color-ink-4": "#1a2c44",
      "--color-gold": "#7dd3fc", "--color-gold-soft": "#bae6fd",
      "--color-gold-deep": "#38bdf8", "--color-bone": "#eef6fd",
      "--color-muted": "#93a9bd",
      "--font-display": "var(--font-inter), system-ui, sans-serif",
    },
  },
  {
    id: "rose-noir",
    name: "Rose Noir",
    mood: "Deep plum-black, rose accent. Softer, female-forward.",
    vars: {
      ...base, "--theme-radius": "28px",
      "--color-ink": "#140a10", "--color-ink-2": "#1d1018",
      "--color-ink-3": "#281622", "--color-ink-4": "#36202f",
      "--color-gold": "#fb7185", "--color-gold-soft": "#fda4af",
      "--color-gold-deep": "#e11d48", "--color-bone": "#fdf0f3",
      "--color-muted": "#bd9aa6",
      "--font-display": "var(--font-archivo), Georgia, serif",
    },
  },
  {
    id: "clean-light",
    name: "Clean Light",
    mood: "Bright, minimal, daylight. Maximum readability.",
    vars: {
      ...base, "--theme-radius": "20px",
      "--color-ink": "#f7f5f0", "--color-ink-2": "#ffffff",
      "--color-ink-3": "#efece4", "--color-ink-4": "#e3ded2",
      "--color-gold": "#0f766e", "--color-gold-soft": "#115e59",
      "--color-gold-deep": "#0b5a53", "--color-bone": "#171512",
      "--color-muted": "#6b6558",
      "--font-display": "var(--font-archivo), Georgia, serif",
    },
  },
];

export const DEFAULT_THEME_ID = "app-dark";

export function themeById(id: unknown): ThemePreset {
  return (
    THEME_PRESETS.find((t) => t.id === id) ??
    THEME_PRESETS.find((t) => t.id === DEFAULT_THEME_ID)!
  );
}

export interface ThemeConfig {
  preset: string;
  version: number;
  /** Primary homepage theme visitors land on (Zayne, 2026-12-25). */
  primary: "dark" | "light";
  /** Visitor sun/moon toggle in the header. */
  toggleEnabled: boolean;
}

export function resolveThemeConfig(raw: unknown): ThemeConfig {
  if (typeof raw === "object" && raw !== null) {
    const r = raw as Record<string, unknown>;
    const version = typeof r.version === "number" ? r.version : 1;
    return {
      // Pre-v11 configs (no primary field) migrate to the dark app
      // primary; every old preset stays in the selector to re-pick.
      preset: r.primary === undefined && version <= 15 ? DEFAULT_THEME_ID : themeById(r.preset).id,
      version,
      primary: r.primary === "light" ? "light" : "dark",
      toggleEnabled: r.toggleEnabled !== false,
    };
  }
  return { preset: DEFAULT_THEME_ID, version: 1, primary: "dark", toggleEnabled: true };
}
