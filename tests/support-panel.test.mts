import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  clampSupportPanelSize,
  parseSupportPanelSize,
  SUPPORT_PANEL_DEFAULT,
} from "../src/lib/support-panel.ts";

let checks = 0;
const eq = (actual: unknown, expected: unknown) => {
  assert.deepEqual(actual, expected);
  checks += 1;
};

eq(clampSupportPanelSize({ width: 100, height: 100 }, { width: 1440, height: 900 }), {
  width: 320,
  height: 420,
});
eq(clampSupportPanelSize({ width: 2000, height: 2000 }, { width: 1440, height: 900 }), {
  width: 720,
  height: 860,
});
eq(clampSupportPanelSize({ width: 700, height: 800 }, { width: 640, height: 700 }), {
  width: 608,
  height: 668,
});
eq(parseSupportPanelSize('{"width":512,"height":640}'), { width: 512, height: 640 });
eq(parseSupportPanelSize("nope"), null);
eq(parseSupportPanelSize('{"width":"512","height":640}'), null);
eq(SUPPORT_PANEL_DEFAULT, { width: 400, height: 600 });

const source = readFileSync(new URL("../src/components/SupportChat.tsx", import.meta.url), "utf8");
for (const needle of [
  "SUPPORT_PANEL_STORAGE_KEY",
  "onDoubleClick={resetSize}",
  "ArrowLeft",
  "Shift",
  "var(--color-ink-2)",
  "var(--color-gold-soft)",
  "var(--theme-radius)",
  "var(--font-display)",
  "nearBottomRef",
  "max-h-[120px]",
]) {
  assert.ok(source.includes(needle), `missing ${needle}`);
  checks += 1;
}
assert.ok(!source.includes("#101711"), "hardcoded panel colour remains");
checks += 1;

console.log(`support-panel: ${checks} checks passed`);
