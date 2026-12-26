// Standing rule: no free trial claim anywhere user facing.
// Store billing is not wired, so Max, Coach, FAQ and pricing copy
// must never quote a trial. The free start is the true PSL score,
// Potential and Coach review.
// Run: node tests/no-trial-claim.test.mts
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");

const support = read("../src/app/api/support/route.ts");
const faq = read("../src/app/faq/page.tsx");
const home = read("../src/app/page.tsx");
const widget = read("../src/components/SupportChat.tsx");

for (const [name, text] of [
  ["support route", support],
  ["faq", faq],
  ["home", home],
  ["support widget", widget],
] as const) {
  assert.ok(
    !/\d+\s*-?\s*day free trial/i.test(text),
    `${name} must not claim a day-count free trial`
  );
  assert.ok(
    !/free trial on (monthly|yearly)/i.test(text),
    `${name} must not claim a plan free trial`
  );
}

// Max and Coach prompts carry the explicit no-trial rule, with the
// truthful free start and local pricing instead.
assert.ok(support.includes("there is no free trial on any plan"));
assert.ok(support.includes("Never claim a trial exists"));
assert.ok(support.includes("true PSL score, Potential and Coach review"));
assert.ok(support.includes("exact local price shows in the app"));
assert.ok(!support.includes("trialDays"));

// FAQ says it plainly too.
assert.ok(faq.includes("There is no free trial."));
assert.ok(faq.includes("exact local Pro pricing shows in the app"));

console.log("no-trial-claim: ok");
