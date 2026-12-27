import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const route = readFileSync("src/app/api/support/route.ts", "utf8");
let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${name}`);
}
function has(text: string) {
  assert.ok(route.includes(text), text);
}
function lacks(text: string) {
  assert.equal(route.includes(text), false, text);
}

check("tabs drawer and routes covered", () => {
  for (const text of [
    "[Home](app:/(tabs))",
    "[Routine](app:/(tabs)/routine)",
    "[Analytics](app:/(tabs)/analytics)",
    "[Coach](app:/(tabs)/coach)",
    "[Community](app:/(tabs)/community)",
    "Hamburger menu",
    "[Profile](app:/profile)",
    "[Templates](app:/templates)",
    "[Notifications](app:/notifications)",
    "[Calendar](app:/calendar)",
  ]) has(text);
});

check("routine task controls covered", () => {
  for (const text of [
    "Why is this task here",
    "Add task button",
    "Today only or Every day",
    "Remove today or Remove every day",
    "Tap its time pill to edit time",
    "tomorrow and rebuilds keep that time",
  ]) has(text);
});

check("coach memory audit covered", () => {
  for (const text of [
    "Pencil in Coach header",
    "[Coach memory](app:/coach-profile)",
    "Discard or Save memory",
    "Coach messages after save",
    "Intake audit is grouped",
    "today first and weekly anchors refine",
  ]) has(text);
});

check("meal analytics community products covered", () => {
  for (const text of [
    "[Meal tracker](app:/meal-tracker)",
    "calories, protein, carbs, fat, fibre, sodium and water",
    "Forum, Knowledge and Products",
    "Knowledge Vault entry",
    "Recommended by Coach",
    "free catalogue stays plain education",
  ]) has(text);
});

check("max floating states exact", () => {
  for (const text of [
    "does not show by default",
    "Hamburger menu Max opens you and turns floating on",
    "Panel minimise chevron or drag down returns the shortcut pill",
    "Dragging the pill to the cross hides it and persists floating off",
    "only hamburger menu Max brings you back",
    "Draft, thread and scroll restore",
  ]) has(text);
});

check("settings exact", () => {
  for (const text of [
    "App icon where supported",
    "collapsed shows only Task reminders and Notification sound",
    "Every task, Coach updates, Pro offers and Come back reminders",
    "No Sound effects row",
    "[Language](app:/language)",
    "[Country](app:/country-picker)",
    "[Privacy policy](app:/legal)",
    "[Terms of service](app:/legal)",
    "Get support on Discord",
    "About Version",
    "Never mention hidden owner unlock",
  ]) has(text);
});

check("billing account offline truth", () => {
  for (const text of [
    "store billing is not wired yet",
    "Restore Purchases currently says nothing to restore yet",
    "No MewMax email account or account sync",
    "Account ID",
    "only a locator, never ownership proof",
    "app opens from last connected state",
    "offline messages queue and send once",
    "Never claim offline AI scoring",
  ]) has(text);
});

check("stale routes and claims removed", () => {
  for (const text of [
    "[Plan builder](app:/plan-builder)",
    "[Sign in](app:/sign-in)",
    "teaser chat",
    "floats on every tab except Coach",
    "detailed posts every few days",
  ]) lacks(text);
});

console.log(`support knowledge: ${passed} checks passed`);
