import assert from "node:assert/strict";
import {
  THEME_PRESETS,
  DEFAULT_THEME_ID,
  isThemeId,
  themeById,
  resolveThemeConfig,
  nextThemeConfig,
} from "../src/lib/themes.ts";

// Exactly three complete themes, App Theme primary default.
assert.deepEqual(
  THEME_PRESETS.map((t) => t.id),
  ["app-dark", "warm-mint", "studio"]
);
assert.equal(isThemeId("studio"), true);
assert.equal(themeById("studio").name, "Studio");
assert.equal(DEFAULT_THEME_ID, "app-dark");
for (const t of THEME_PRESETS) {
  assert.ok(t.traits.length >= 3, `${t.id} traits`);
  assert.ok(t.vars["--color-ink"], `${t.id} tokens`);
}

// Removed palettes and junk fall back to App Theme.
for (const old of ["clean-light", "obsidian-mint", "royal-gold", "ice-blue", "rose-noir", "", null, 42]) {
  assert.equal(themeById(old).id, "app-dark", `fallback ${String(old)}`);
  assert.equal(isThemeId(old), false);
}
assert.equal(
  resolveThemeConfig({ preset: "clean-light", previous: "clean-light", primary: "dark", version: 9 }).preset,
  "app-dark"
);
assert.equal(resolveThemeConfig({ preset: "clean-light", previous: "clean-light", primary: "dark", version: 9 }).previous, "app-dark");
assert.equal(resolveThemeConfig(null).preset, "app-dark");
assert.equal(resolveThemeConfig(undefined).previous, "app-dark");
// Pre-v11 config migrates to App Theme primary.
assert.equal(resolveThemeConfig({ preset: "warm-mint", version: 3 }).preset, "app-dark");
// Valid config round trips.
const cfg = resolveThemeConfig({
  preset: "warm-mint", previous: "app-dark", version: 7,
  primary: "light", toggleEnabled: false,
});
assert.deepEqual(cfg, {
  preset: "warm-mint", previous: "app-dark", version: 7,
  primary: "light", toggleEnabled: false,
});

// Apply remembers previous, rollback swaps, twice returns.
const applied = nextThemeConfig(cfg, { type: "apply", preset: "app-dark" })!;
assert.equal(applied.preset, "app-dark");
assert.equal(applied.previous, "warm-mint");
assert.equal(applied.version, 8);
const rolled = nextThemeConfig(applied, { type: "rollback" })!;
assert.equal(rolled.preset, "warm-mint");
assert.equal(rolled.previous, "app-dark");
assert.equal(nextThemeConfig(rolled, { type: "rollback" })!.preset, "app-dark");
// Re-applying the live theme keeps rollback target intact.
assert.equal(
  nextThemeConfig(cfg, { type: "apply", preset: "warm-mint" })!.previous,
  "app-dark"
);
// Unknown preset rejected, never silently switched.
assert.equal(nextThemeConfig(cfg, { type: "apply", preset: "clean-light" }), null);
assert.equal(nextThemeConfig(cfg, { type: "apply", preset: undefined }), null);
// Visitor controls validated.
assert.equal(nextThemeConfig(cfg, { type: "setPrimary", primary: "dark" })!.primary, "dark");
assert.equal(nextThemeConfig(cfg, { type: "setPrimary", primary: "blue" }), null);
assert.equal(nextThemeConfig(cfg, { type: "setToggle", toggleEnabled: true })!.toggleEnabled, true);
assert.equal(nextThemeConfig(cfg, { type: "setToggle", toggleEnabled: "yes" }), null);

console.log("themes.test.mts: all assertions passed");
