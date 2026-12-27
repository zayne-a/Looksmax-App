/**
 * Complete website themes (Zayne, 2026-12-26). Shopify-style themes,
 * not colour palettes: each theme is a full presentation system
 * (layout, hero composition, typography, nav, cards, buttons,
 * footer, spacing) over one shared content source. Presentation
 * lives in src/app/themes.css scoped by html[data-site-theme];
 * this file owns identity, tokens and config resolution.
 *
 * Three themes. App Theme is primary and default, always
 * available to switch back. Warm Mint is the editorial magazine
 * look. Studio (2026-12-27) is the image-led Cal AI style design
 * over the same content: ivory or near-black, left-aligned hero,
 * huge tilted phones, white cards, huge white space. Visitors
 * switch themes in the header; light/dark stays a separate
 * toggle and Studio works in both. Removed ids (clean-light,
 * obsidian, royal, ice, rose) resolve to App Theme.
 */

export type ThemeId = "app-dark" | "warm-mint" | "studio";

export interface ThemePreset {
  id: ThemeId;
  name: string;
  mood: string;
  traits: string[];
  vars: Record<string, string>;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: "app-dark",
    name: "App Theme",
    mood: "Primary MewMax look. Dark green black, mint, coral and yellow, matching the app.",
    traits: ["Split hero + phones", "Bold sans", "Pill buttons", "Rounded cards"],
    vars: {
      "--theme-radius": "24px",
      "--theme-density": "1",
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
    mood: "Magazine editorial. Serif italic headlines, ruled columns, quiet luxury of print.",
    traits: ["Editorial hero", "Serif italic", "Text link buttons", "Ruled columns"],
    vars: {
      "--theme-radius": "6px",
      "--theme-density": "1.08",
      "--color-ink": "#16130f", "--color-ink-2": "#1d1914",
      "--color-ink-3": "#262019", "--color-ink-4": "#3a3021",
      "--color-gold": "#74b89b", "--color-gold-soft": "#a8d8c2",
      "--color-gold-deep": "#5da88c", "--color-bone": "#f3ede2",
      "--color-muted": "#b3a894",
      "--font-display": "var(--font-archivo), Georgia, serif",
    },
  },
  {
    id: "studio",
    name: "Studio",
    mood: "Image-led product look. Ivory light or near-black dark, black text, huge tilted phones, white cards.",
    traits: ["Image-led hero", "Left-aligned type", "White cards", "Huge white space"],
    vars: {
      "--theme-radius": "18px",
      "--theme-density": "1",
      "--color-ink": "#0a0f0c", "--color-ink-2": "#101613",
      "--color-ink-3": "#171f1a", "--color-ink-4": "#243028",
      "--color-gold": "#35c47c", "--color-gold-soft": "#b9f5d0",
      "--color-gold-deep": "#1d7a4d", "--color-bone": "#f4f6f2",
      "--color-muted": "#9db3a6",
      "--font-display": "var(--font-inter), system-ui, sans-serif",
    },
  },
];

export const DEFAULT_THEME_ID: ThemeId = "app-dark";

export function isThemeId(id: unknown): id is ThemeId {
  return THEME_PRESETS.some((t) => t.id === id);
}

export function themeById(id: unknown): ThemePreset {
  return (
    THEME_PRESETS.find((t) => t.id === id) ??
    THEME_PRESETS.find((t) => t.id === DEFAULT_THEME_ID)!
  );
}

export interface ThemeConfig {
  preset: ThemeId;
  /** Theme live before the last switch, for one tap rollback. */
  previous: ThemeId;
  version: number;
  /** Primary homepage look visitors land on (App Theme dark/light). */
  primary: "dark" | "light";
  /** Visitor sun/moon toggle in the header. */
  toggleEnabled: boolean;
}

export const DEFAULT_THEME_CONFIG: ThemeConfig = {
  preset: DEFAULT_THEME_ID,
  previous: DEFAULT_THEME_ID,
  version: 1,
  primary: "dark",
  toggleEnabled: true,
};

export function resolveThemeConfig(raw: unknown): ThemeConfig {
  if (typeof raw === "object" && raw !== null) {
    const r = raw as Record<string, unknown>;
    const version = typeof r.version === "number" ? r.version : 1;
    // Pre-v11 configs (no primary field) migrate to the App Theme
    // primary. Removed palette ids fall back to App Theme.
    const preset =
      r.primary === undefined && version <= 15
        ? DEFAULT_THEME_ID
        : themeById(r.preset).id;
    return {
      preset,
      previous: isThemeId(r.previous) ? r.previous : DEFAULT_THEME_ID,
      version,
      primary: r.primary === "light" ? "light" : "dark",
      toggleEnabled: r.toggleEnabled !== false,
    };
  }
  return { ...DEFAULT_THEME_CONFIG };
}

export type ThemeAction =
  | { type: "apply"; preset: unknown; primary?: unknown }
  | { type: "rollback" }
  | { type: "setPrimary"; primary: unknown }
  | { type: "setToggle"; toggleEnabled: unknown };

/**
 * Pure config transition for apply, rollback and visitor controls.
 * Returns null for an unknown preset so callers can reject instead
 * of silently switching. Rollback swaps current and previous, so
 * rolling back twice returns to the theme you came from.
 */
export function nextThemeConfig(
  current: ThemeConfig,
  action: ThemeAction
): ThemeConfig | null {
  const base = { ...current, version: current.version + 1 };
  switch (action.type) {
    case "apply": {
      if (!isThemeId(action.preset)) return null;
      return {
        ...base,
        preset: action.preset,
        primary:
          action.primary === "light" || action.primary === "dark"
            ? action.primary
            : current.primary,
        previous:
          action.preset === current.preset ? current.previous : current.preset,
      };
    }
    case "rollback":
      return { ...base, preset: current.previous, previous: current.preset };
    case "setPrimary":
      if (action.primary !== "dark" && action.primary !== "light") return null;
      return { ...base, primary: action.primary };
    case "setToggle":
      if (typeof action.toggleEnabled !== "boolean") return null;
      return { ...base, toggleEnabled: action.toggleEnabled };
  }
}
