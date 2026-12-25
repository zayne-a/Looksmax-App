// Run: node scripts/score-reliability.test.mjs
import assert from "node:assert";
import {
  buildAttemptPlan, payloadTooLarge, providerErrorCode,
  sanitiseScanRequestId, scoringResponseSchema, MAX_PROVIDER_ATTEMPTS,
} from "../src/lib/score-reliability.ts";

// Retry count: never more than 2, never same model twice.
assert.equal(MAX_PROVIDER_ATTEMPTS, 2);
let plan = buildAttemptPlan("lite", "flash", [3, 5, 7, 9]);
assert.deepEqual(plan, [{ model: "lite", keyIndex: 3 }, { model: "flash", keyIndex: 5 }]);
plan = buildAttemptPlan("lite", "flash", [0]); // single paid key later
assert.deepEqual(plan, [{ model: "lite", keyIndex: 0 }, { model: "flash", keyIndex: 0 }]);
assert.deepEqual(buildAttemptPlan("lite", "lite", [0, 1]), [{ model: "lite", keyIndex: 0 }]);
assert.deepEqual(buildAttemptPlan("lite", "flash", []), []);

// Payload budget below Vercel 4.5MB wall.
assert.equal(payloadTooLarge(2_200_000, 1_200_000), false);
assert.equal(payloadTooLarge(2_500_000, 0), true);
assert.equal(payloadTooLarge(2_400_000, 1_200_001), true);
assert.equal(payloadTooLarge(2_400_000, 1_200_000), false);

// Distinct provider codes, body never surfaced.
assert.equal(providerErrorCode(429, ""), "provider_quota");
assert.equal(providerErrorCode(400, "RESOURCE_EXHAUSTED"), "provider_quota");
assert.equal(providerErrorCode(403, ""), "provider_auth");
assert.equal(providerErrorCode(503, ""), "provider_unavailable");
assert.equal(providerErrorCode(400, "bad schema"), "provider_error");

// Request id sanitising.
assert.equal(sanitiseScanRequestId("scan-abc_123.xyz"), "scan-abc_123.xyz");
assert.equal(sanitiseScanRequestId("bad id with spaces"), null);
assert.equal(sanitiseScanRequestId("short"), null);
assert.equal(sanitiseScanRequestId(42), null);

// Schema mirrors prompt shape, regions only for Pro.
const free = scoringResponseSchema(false);
assert.ok(!("regions" in free.properties));
assert.ok(free.required.includes("potential"));
const pro = scoringResponseSchema(true);
assert.ok(pro.required.includes("regions"));
assert.deepEqual(pro.properties.boneStructure.required, ["reason", "score"]);
const full = scoringResponseSchema(true, true);
assert.ok(full.required.includes("harmony") && full.required.includes("overall"));
assert.ok(!("overall" in pro.properties));
console.log("score-reliability tests passed");
