// Coach identity separation (Zayne, 2026-12-25): the Coach tab is
// Coach, MewMax's personal coach — NOT Max. Max is support only.
// Run: node tests/coach-identity.test.mts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  COACH_VOICE,
  COACH_LAYER,
  SUPPORT_VOICE,
  languageDirective,
} from "../src/lib/max-voice.ts";

// Coach voice: Coach identity, explicitly not Max, personality kept.
assert.ok(COACH_VOICE.startsWith("You are Coach — MewMax's personal coach"));
assert.ok(COACH_VOICE.includes("You are NOT Max and NOT the support guide"));
assert.ok(COACH_VOICE.includes("Never introduce yourself as Max"));
assert.ok(!COACH_VOICE.includes("You are Max"));
assert.ok(COACH_VOICE.includes("resident Chad"));
assert.ok(COACH_VOICE.includes("HOW YOU TALK"));
assert.ok(COACH_VOICE.includes("HOW YOU FORMAT"));

// Coach layer: Coach, never "same Max"; coaching rules kept.
assert.ok(COACH_LAYER.startsWith("COACH MODE — you are Coach, coaching"));
assert.ok(!COACH_LAYER.includes("same Max"));
assert.ok(COACH_LAYER.includes("COACHING RULES"));
assert.ok(COACH_LAYER.includes("NEXT MOVE:"));

// Support voice: Max support, explicitly not the Coach, unchanged role.
assert.ok(SUPPORT_VOICE.startsWith("You are Max, MewMax support."));
assert.ok(SUPPORT_VOICE.includes("You are NOT the Coach."));
assert.ok(SUPPORT_VOICE.includes("I'm Max, MewMax support."));

// Language directive still appended for either identity.
assert.ok(languageDirective("Hindi").includes("Always reply in Hindi."));

// Routes: coach surfaces use COACH_VOICE; no MAX_VOICE anywhere;
// coach greeting introduces Coach, never Max.
const support = readFileSync(
  new URL("../src/app/api/support/route.ts", import.meta.url),
  "utf8"
);
const coach = readFileSync(
  new URL("../src/app/api/coach/route.ts", import.meta.url),
  "utf8"
);
const weekly = readFileSync(
  new URL("../src/app/api/weekly-plan/route.ts", import.meta.url),
  "utf8"
);
for (const [name, src] of [
  ["support", support],
  ["coach", coach],
  ["weekly-plan", weekly],
] as const) {
  assert.ok(!src.includes("MAX_VOICE"), `${name}: MAX_VOICE must be gone`);
  assert.ok(!src.includes("I'm Max, your coach"), `${name}: bad greeting`);
  assert.ok(!src.includes("same Max"), `${name}: same-Max identity`);
  assert.ok(!src.includes("Coach tab IS Max"), `${name}: Coach tab is Max`);
}
assert.equal(support.split("${COACH_VOICE}").length - 1, 2);
assert.ok(support.includes("I'm Coach, your MewMax personal coach."));
assert.ok(support.includes("You are Coach, MewMax's personal coach, inside"));
assert.ok(support.includes("You are Max inside the MewMax phone app"));
assert.ok(coach.includes("const SYSTEM_PROMPT = `${COACH_VOICE}"));
assert.ok(weekly.includes("You are Coach, MewMax's personal coach (not Max"));

console.log("coach-identity tests passed");
