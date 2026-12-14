// @ts-nocheck
/**
 * AI capacity model arithmetic.
 * Run: node tests/ai-capacity.test.mts   (Node >= 22, type stripping)
 */
import assert from "node:assert";
import {
  FREE_QUOTA,
  LANES,
  SCENARIOS,
  burstPerMinutePerProject,
  effectivePerProjectPerDay,
  paidCostPerAction,
  projectsNeeded,
  scenarioPaidMonthly,
  scenarioPoolProjects,
  scenarioProjects,
} from "../src/lib/ai-capacity.ts";

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
};
const lane = (name) => LANES.find((l) => l.name.startsWith(name));

check("flash free quota is the binding 20 RPD, lite is 500", () => {
  assert.strictEqual(FREE_QUOTA["gemini-3.6-flash"].rpd, 20);
  assert.strictEqual(FREE_QUOTA["gemini-3.5-flash-lite"].rpd, 500);
});

check("one free project sustains ~12 face scans/day after reserve+tax", () => {
  const v = effectivePerProjectPerDay(lane("face scan"));
  assert.ok(v > 11 && v < 13, `got ${v}`);
});

check("one free project sustains ~318 coach messages/day", () => {
  const v = effectivePerProjectPerDay(lane("native coach"));
  assert.ok(v > 300 && v < 340, `got ${v}`);
});

check("premium plan is the most expensive lane per project-day", () => {
  const v = effectivePerProjectPerDay(lane("premium plan"));
  assert.ok(v > 2 && v < 3, `got ${v}`); // ~2.3 plans/project/day
});

check("meal lane leads with smartest Flash on one borrowed key", () => {
  assert.strictEqual(lane("meal photo").model, "gemini-3.8-flash");
  const v = effectivePerProjectPerDay(lane("meal photo"));
  assert.ok(v > 12 && v < 14, `got ${v}`);
});

check("burst is RPM-bound, not TPM-bound, for face scans", () => {
  const v = burstPerMinutePerProject(lane("face scan"));
  assert.ok(v > 4 && v < 5, `got ${v}`); // 5 RPM / 1.15
});

check("projectsNeeded rounds up and handles zero", () => {
  assert.strictEqual(projectsNeeded(lane("face scan"), 0), 0);
  assert.strictEqual(projectsNeeded(lane("face scan"), 12), 1);
  assert.strictEqual(projectsNeeded(lane("face scan"), 13), 2);
});

check("scenario project counts grow monotonically", () => {
  const totals = SCENARIOS.map((s) =>
    Object.values(scenarioPoolProjects(s)).reduce((a, b) => a + b, 0)
  );
  // Buckets inside one pool share projects: pool total <= bucket sum.
  for (const s of SCENARIOS) {
    const bucketSum = Object.values(scenarioProjects(s)).reduce((a, b) => a + b, 0);
    const poolSum = Object.values(scenarioPoolProjects(s)).reduce((a, b) => a + b, 0);
    assert.ok(poolSum <= bucketSum);
  }
  for (let i = 1; i < totals.length; i++) assert.ok(totals[i] > totals[i - 1]);
  console.log("  scenario total free projects:", totals.join(" / "));
});

check("paid face scan at Jan-2027 prices is ~1.6 cents", () => {
  const v = paidCostPerAction(lane("face scan"), "jan2027");
  assert.ok(v > 0.012 && v < 0.02, `got ${v}`);
});

check("paid premium plan at Jan-2027 prices is ~18 cents", () => {
  const v = paidCostPerAction(lane("premium plan"), "jan2027");
  assert.ok(v > 0.14 && v < 0.22, `got ${v}`);
});

check("scenario paid monthly bills are sane and ordered", () => {
  const bills = SCENARIOS.map((s) => scenarioPaidMonthly(s, "jan2027"));
  for (let i = 1; i < bills.length; i++) assert.ok(bills[i] > bills[i - 1]);
  console.log(
    "  scenario paid $/mo (Jan-2027):",
    bills.map((b) => b.toFixed(0)).join(" / ")
  );
});

console.log(`\n${passed} checks passed`);
