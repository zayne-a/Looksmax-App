import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

assert.ok(existsSync(new URL("../src/app/admin/layout.tsx", import.meta.url)), "admin layout exists");
assert.ok(existsSync(new URL("../src/app/admin/loading.tsx", import.meta.url)), "admin loading exists");

const layout = read("src/app/admin/layout.tsx");
assert.match(layout, /AdminGateShell/, "layout gates once via shell");

const shell = read("src/components/admin/AdminShell.tsx");
for (const href of ["/admin", "/admin/users", "/admin/portal", "/admin/forum", "/admin/content", "/admin/funnel", "/admin/coupons", "/admin/android", "/admin/settings"]) {
  assert.ok(shell.includes(`href: "${href}"`), `nav has ${href}`);
}
assert.match(shell, /useAdmin/, "shell exports useAdmin");
assert.match(shell, /⌘K|metaKey/, "search shortcut");
assert.match(shell, /aria-label="Admin quick"/, "phone bottom nav");

const pages = [
  "src/app/admin/page.tsx",
  "src/app/admin/users/page.tsx",
  "src/app/admin/portal/page.tsx",
  "src/app/admin/forum/page.tsx",
  "src/app/admin/content/page.tsx",
  "src/app/admin/funnel/page.tsx",
  "src/app/admin/coupons/page.tsx",
  "src/app/admin/android/page.tsx",
  "src/app/admin/settings/page.tsx",
];
for (const page of pages) {
  const src = read(page);
  assert.ok(!src.includes("window.confirm"), `${page} no window.confirm`);
  assert.ok(!src.includes("window.prompt"), `${page} no window.prompt`);
  assert.ok(!src.includes("<AdminGate>"), `${page} does not re-gate`);
}

const gate = read("src/components/admin/AdminGate.tsx");
assert.match(gate, /NotFoundExperience/, "non-admins still see real 404");
assert.match(gate, /\/api\/admin\/pro/, "gate probe unchanged");

console.log("admin-shell: all checks passed");
