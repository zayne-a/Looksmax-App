// Run: node scripts/scoring-executors.test.mjs
import assert from "node:assert";
import { getExecutor, EXECUTORS } from "../src/lib/scoring-executors.ts";
import { decideEngine, resolveEngineConfig, DEFAULT_ENGINE_CONFIG } from "../src/lib/scoring-engine.ts";
// Same contract, every engine registered.
for (const id of ["hybrid-v6","automated-v1","ai-gemini-full","ai-paid-provider"]) {
  assert.ok(EXECUTORS[id], id);
  assert.equal(typeof EXECUTORS[id].assemble, "function");
}
// Config-only switch proof: same user, config flips engine.
const cfg = (e) => resolveEngineConfig({ defaultEngine: e, automatedApproved: true });
assert.equal(decideEngine(cfg("hybrid-v6"), { userId: "u1" }).engine, "hybrid-v6");
assert.equal(decideEngine(cfg("ai-gemini-full"), { userId: "u1" }).engine, "ai-gemini-full");
assert.equal(decideEngine(cfg("ai-paid-provider"), { userId: "u1" }).engine, "ai-paid-provider");
assert.equal(decideEngine(cfg("automated-v1"), { userId: "u1" }).engine, "automated-v1");
assert.equal(decideEngine(DEFAULT_ENGINE_CONFIG, { userId: "u1" }).engine, "ai-gemini-full");
// Rollback force wins over any config.
assert.equal(decideEngine(cfg("ai-gemini-full"), { userId: "u1", forceEngine: "hybrid-v6" }).engine, "hybrid-v6");
// Full AI assembly: anchor calibration, no floor.
const full = getExecutor("ai-gemini-full");
assert.equal(full.assemble({ geometry: null, rawOverall: 4.8, model: "gemini-3-flash-preview" }).finalPsl, 3.4);
assert.equal(full.assemble({ geometry: null, rawOverall: 6.2, model: "gemini-3-flash-preview" }).finalPsl, 5.2);
assert.equal(full.assemble({ geometry: null, rawOverall: 7.0, model: "gemini-3-flash-preview" }).finalPsl, 6.25);
assert.equal(full.assemble({ geometry: null, rawOverall: 8.0, model: "gemini-3-flash-preview" }).finalPsl, 7.5);
// Trait caps: heavy fat caps at 3.2 even on generous raw.
const capped = full.assemble({ geometry: null, rawOverall: 7.0, model: "gemini-3-flash-preview",
  criteria: { facialLeanness: {score:30}, boneStructure:{score:70}, harmony:{score:70}, skinQuality:{score:70}, eyeArea:{score:70} } });
assert.equal(capped.finalPsl, 3.2);
assert.equal(capped.record.traitCapped, true);
assert.equal(full.assemble({ geometry: null, rawOverall: 0.5, model: "gemini-3-flash-preview" }).finalPsl, 0.23);
assert.equal(getExecutor("ai-paid-provider").needsProvider, true);
// Automated assembly: geometry only, no provider.
const auto = getExecutor("automated-v1");
assert.equal(auto.needsProvider, false);
assert.equal(auto.assemble({ geometry: { geometryPsl: 4.25 }, rawOverall: null, model: "automated" }).finalPsl, 4.25);
assert.equal(auto.assemble({ geometry: null, rawOverall: null, model: "automated" }).finalPsl, null);
console.log("scoring-executors tests passed");
