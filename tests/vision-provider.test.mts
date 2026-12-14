// @ts-nocheck
/** Provider abstraction + benchmark metrics, mock-only.
 * Run: node tests/vision-provider.test.mts */
import assert from "node:assert";
import {
  VISION_ADAPTERS,
  fitLinearCalibration,
  summariseBenchmark,
} from "../src/lib/vision-provider.ts";

let passed = 0;
const check = (name, fn) => {
  fn();
  passed += 1;
  console.log(`ok - ${name}`);
};

const request = {
  task: "face_soft",
  promptVersion: "mewmax-vision-benchmark-v1",
  system: "system",
  userText: "score soft slice only",
  images: [
    { mimeType: "image/jpeg", base64: "Zm9v", role: "front" },
    { mimeType: "image/jpeg", base64: "YmFy", role: "side" },
  ],
  temperature: 0,
  maxOutputTokens: 800,
  thinkingLevel: "minimal",
};

check("Gemini and OpenAI builders carry identical canonical prompt/images", () => {
  const gemini = VISION_ADAPTERS["gemini-3.6-flash"].buildRequest(
    request,
    "test-key"
  );
  const terra = VISION_ADAPTERS["gpt-6.1-terra"].buildRequest(
    request,
    "test-key"
  );
  const geminiBody = JSON.parse(gemini.init.body);
  const terraBody = JSON.parse(terra.init.body);
  assert.strictEqual(geminiBody.systemInstruction.parts[0].text, "system");
  assert.strictEqual(terraBody.messages[0].content, "system");
  assert.strictEqual(geminiBody.contents[0].parts.length, 3);
  assert.strictEqual(terraBody.messages[1].content.length, 3);
  assert.strictEqual(
    geminiBody.generationConfig.thinkingConfig.thinkingLevel,
    "minimal"
  );
  assert.strictEqual(terraBody.model, "gpt-6.1-terra");
});

check("provider parsers normalise text and usage", () => {
  const gemini = VISION_ADAPTERS["gemini-3.6-flash"].parseResponse(
    {
      candidates: [{ content: { parts: [{ text: "{\"ok\":true}" }] } }],
      usageMetadata: {
        promptTokenCount: 100,
        cachedContentTokenCount: 20,
        candidatesTokenCount: 10,
      },
    },
    123
  );
  const luna = VISION_ADAPTERS["gpt-6-luna"].parseResponse(
    {
      choices: [{ message: { content: "{\"ok\":true}" } }],
      usage: {
        prompt_tokens: 100,
        prompt_tokens_details: { cached_tokens: 20 },
        completion_tokens: 10,
      },
    },
    45
  );
  assert.strictEqual(gemini.inputTokens, 100);
  assert.strictEqual(luna.cachedInputTokens, 20);
  assert.strictEqual(luna.latencyMs, 45);
});

check("benchmark summary separates locked test and repeatability", () => {
  const rows = [];
  for (const [subjectId, truth, predictions] of [
    ["a", 2, [2.1, 2.2, 2.0]],
    ["b", 5, [5.2, 5.0, 5.1]],
    ["c", 7.7, [7.6, 7.8, 7.7]],
  ]) {
    predictions.forEach((prediction, repeat) =>
      rows.push({
        subjectId,
        provider: "gpt-6.1-terra",
        split: "locked_test",
        repeat,
        latencyMs: 1000 + repeat * 100,
        ok: true,
        prediction,
        truth,
        proteinPrediction: 50,
        proteinTruth: 40,
      })
    );
  }
  rows.push({
    subjectId: "calibration-only",
    provider: "gpt-6.1-terra",
    split: "calibration",
    repeat: 0,
    latencyMs: 1,
    ok: true,
    prediction: 8,
    truth: 1,
  });
  const [summary] = summariseBenchmark(rows);
  assert.strictEqual(summary.records, 9);
  assert.ok(summary.mae < 0.15);
  assert.ok(summary.spearman > 0.94);
  assert.ok(summary.repeatability.meanRange <= 0.21);
  assert.strictEqual(summary.proteinMape, 0.25);
});

check("calibration fit is exact on calibration anchors", () => {
  const fit = fitLinearCalibration([
    { raw: 50, truth: 2 },
    { raw: 75, truth: 7.5 },
  ]);
  assert.ok(Math.abs(fit.slope - 0.22) < 1e-9);
  assert.ok(Math.abs(fit.intercept + 9) < 1e-9);
});

console.log(`\n${passed} vision-provider checks passed`);
