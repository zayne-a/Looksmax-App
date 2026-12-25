// Run: node scripts/scoring-engine.test.mjs
import assert from "node:assert";
import { decideEngine, resolveEngineConfig, DEFAULT_ENGINE_CONFIG, executedEngine, isFullAiEngine } from "../src/lib/scoring-engine.ts";
const base = { ...DEFAULT_ENGINE_CONFIG };
// Default: complete/full AI scan (Zayne, 2026-12-25).
assert.equal(decideEngine(base, { userId: "u1" }).engine, "ai-gemini-full");
// Rollout targeting + percent.
const roll = resolveEngineConfig({ rolloutEngine: "ai-paid-provider", rolloutPercent: 100, platforms: ["android"] });
assert.equal(decideEngine(roll, { userId: "u1", platform: "android" }).engine, "ai-paid-provider");
assert.equal(decideEngine(roll, { userId: "u1", platform: "ios" }).engine, "ai-gemini-full");
// Guardrail: unproved automated capped at 5%, never default.
const auto = resolveEngineConfig({ rolloutEngine: "automated-v1", rolloutPercent: 100 });
let automated = 0;
for (let i = 0; i < 1000; i++) if (decideEngine(auto, { userId: `user-${i}` }).engine === "automated-v1") automated++;
assert.ok(automated <= 80, `automated slice ${automated} exceeds guardrail`);
const autoDefault = resolveEngineConfig({ defaultEngine: "automated-v1" });
const d = decideEngine(autoDefault, { userId: "u1" });
assert.equal(d.engine, "ai-gemini-full"); assert.equal(d.guardrailApplied, true);
// Instant rollback force wins.
assert.equal(decideEngine(roll, { userId: "u1", platform: "android", forceEngine: "hybrid-v6" }).engine, "hybrid-v6");
// App version targeting.
const ver = resolveEngineConfig({ rolloutEngine: "ai-gemini-full", rolloutPercent: 100, minAppVersion: "2.0.0" });
assert.equal(decideEngine(ver, { userId: "u1", appVersion: "1.9.0" }).engine, "ai-gemini-full");
assert.equal(decideEngine(ver, { userId: "u1", appVersion: "2.1.0" }).engine, "ai-gemini-full");
assert.equal(executedEngine("ai-gemini-full", false, false), "ai-gemini-full");
assert.equal(executedEngine("ai-gemini-full", true, true), "ai-paid-provider");
assert.equal(executedEngine("ai-paid-provider", true, false), "ai-gemini-full");
assert.equal(executedEngine("hybrid-v6", true, true), "hybrid-v6");
assert.ok(isFullAiEngine("ai-paid-provider") && !isFullAiEngine("hybrid-v6"));
console.log("scoring-engine tests passed");
