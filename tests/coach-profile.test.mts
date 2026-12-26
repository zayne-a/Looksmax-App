import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  coachProfileSummaryFromRecord,
  coachReplyStyle,
} from "../src/lib/coach-profile.ts";

const summary = coachProfileSummaryFromRecord({
  version: 1,
  answers: {
    goals: ["Clear skin"],
    products: [
      {
        name: "Gentle cleanser",
        decision: "keep",
        frequency: "Nightly",
        reaction: "No sting",
      },
    ],
    allergies: "Fragrance",
    budget: "1500 rupees",
    doesNotWant: ["No harsh actives"],
  },
});
assert.match(summary, /Clear skin/);
assert.match(summary, /Gentle cleanser \(keep/);
assert.match(summary, /Fragrance/);
assert.equal(coachReplyStyle("Why is progress stuck?"), "audit");
assert.equal(coachReplyStyle("How do I apply this?"), "steps");
assert.equal(coachReplyStyle("My skin is swelling"), "safety");
assert.equal(coachReplyStyle("Hello Coach"), "normal");

const home = readFileSync("src/app/page.tsx", "utf8");
assert.match(home, /Coach remembers your answers, editable by you/);
assert.match(home, /\$9\.99 \/ month/);
assert.match(home, /\$19\.98 a month/);
assert.match(home, /\$49\.98 a year/);
assert.match(home, /Free true PSL and Potential/);
assert.match(home, /US App Store offers checked 26 Dec 2026/);
const faq = readFileSync("src/app/faq/page.tsx", "utf8");
assert.match(faq, /What happens after I buy Pro/);
assert.match(faq, /editable records you control/);
assert.doesNotMatch(home + faq, /—|–/);

console.log("coach-profile: all pass");
