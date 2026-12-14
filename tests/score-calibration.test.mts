// @ts-nocheck
/** Strict Lite score translation, zero quota.
 * Run: node tests/score-calibration.test.mts */
import assert from "node:assert";
import {
  calibrateLiteEntries,
  calibrateLiteScore,
} from "../src/lib/score-calibration.ts";

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
};

check("fat anchor soft read lands near strict 50, not generous 59", () => {
  assert.strictEqual(calibrateLiteScore(59.4), 50.1);
});

check("chad soft read lands near 70, ordinary near 66", () => {
  assert.strictEqual(calibrateLiteScore(84.2), 70);
  assert.strictEqual(calibrateLiteScore(79.9), 66.5);
});

check("weak reads stay weak and ordering is preserved", () => {
  assert.ok(calibrateLiteScore(35) < 35);
  assert.ok(calibrateLiteScore(45) < calibrateLiteScore(65));
  assert.ok(calibrateLiteScore(65) < calibrateLiteScore(85));
});

check("null stays null and scale clamps", () => {
  assert.strictEqual(calibrateLiteScore(null), null);
  assert.strictEqual(calibrateLiteScore(100), 82.6);
  assert.strictEqual(calibrateLiteScore(0), 2.6);
});

check("entries translate except skipped photo quality", () => {
  const out = calibrateLiteEntries(
    {
      facialLeanness: { score: 45, reason: "soft jaw" },
      photoQuality: { score: 85, reason: "clear" },
    },
    ["photoQuality"]
  );
  assert.strictEqual(out.facialLeanness.score, 38.6);
  assert.strictEqual(out.photoQuality.score, 85);
});

console.log(`\n${passed} score-calibration checks passed`);
