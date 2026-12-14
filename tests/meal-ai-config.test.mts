// @ts-nocheck
/** Meal key/model selection, fake keys only (zero quota).
 * Run: node tests/meal-ai-config.test.mts */
import assert from "node:assert";
import {
  MEAL_FALLBACK_MODEL,
  MEAL_LEAD_MODEL,
  selectMealKeys,
} from "../src/lib/meal-ai-config.ts";

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
};

check("smartest current Flash leads, older Flash is fallback", () => {
  assert.strictEqual(MEAL_LEAD_MODEL, "gemini-3-flash-preview");
  assert.strictEqual(MEAL_FALLBACK_MODEL, "gemini-3.6-flash");
});

check("dedicated meal keys take priority over main pool", () => {
  assert.deepStrictEqual(
    selectMealKeys({
      MEAL_GEMINI_API_KEYS: "meal-a,meal-b",
      GEMINI_API_KEYS: "main-a,main-b",
    }),
    { keys: ["meal-a", "meal-b"], source: "dedicated" }
  );
});

check("without dedicated keys exactly one deterministic main key is borrowed", () => {
  assert.deepStrictEqual(
    selectMealKeys({ GEMINI_API_KEYS: "main-a,main-b,main-c,main-b" }),
    { keys: ["main-c"], source: "shared-one" }
  );
  assert.deepStrictEqual(selectMealKeys({ GEMINI_API_KEY: " only " }), {
    keys: ["only"],
    source: "shared-one",
  });
});

check("no keys anywhere stays unconfigured", () => {
  assert.deepStrictEqual(selectMealKeys({}), { keys: [], source: "none" });
});

console.log(`\n${passed} meal-ai-config checks passed`);
