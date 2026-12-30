// @ts-nocheck
/** OpenRouter routing, fake keys only (zero quota).
 * Run: node tests/openrouter.test.mts */
import assert from "node:assert";
import { readFileSync } from "node:fs";
import {
  DEFAULT_AI_ROUTING,
  buildOpenRouterBody,
  completeOpenRouter,
  completeOpenRouterLadder,
  modelChoiceForJob,
  openOpenRouterStream,
  openRouterLaneConfigured,
  providersForModel,
  resetOpenRouterGuardsForTests,
  resolveAiRouting,
} from "../src/lib/openrouter.ts";

let passed = 0;
const check = async (name, fn) => {
  resetOpenRouterGuardsForTests();
  await fn();
  passed += 1;
  console.log(`ok - ${name}`);
};

const ENV = {
  OPENROUTER_COACH_API_KEY: "coach-test-key",
  OPENROUTER_PLAN_API_KEY: "plan-test-key",
  OPENROUTER_MEAL_API_KEY: "meal-test-key",
  OPENROUTER_FALLBACK_API_KEY: "fallback-test-key",
  OPENROUTER_MAX_API_KEY: "max-test-key",
};

const jsonResponse = (text, extra = {}) =>
  new Response(
    JSON.stringify({
      choices: [{ message: { content: text } }],
      provider: "Featherless",
      usage: { prompt_tokens: 1000, completion_tokens: 100, cost: 0.0001 },
      ...extra,
    }),
    { status: 200, headers: { "Content-Type": "application/json" } }
  );

await check("Qwen4 is the default primary for coach, plan and meal", () => {
  assert.strictEqual(DEFAULT_AI_ROUTING.coachModel, "qwen4");
  assert.strictEqual(DEFAULT_AI_ROUTING.planModel, "qwen4");
  assert.strictEqual(DEFAULT_AI_ROUTING.mealModel, "qwen4");
  for (const job of ["coach", "plan", "meal"]) {
    assert.strictEqual(modelChoiceForJob(job, DEFAULT_AI_ROUTING, ENV), "qwen4");
  }
  assert.strictEqual(DEFAULT_AI_ROUTING.maxFallback, true);
  assert.strictEqual(DEFAULT_AI_ROUTING.maxModel, "qwen37");
  assert.strictEqual(
    modelChoiceForJob("max", DEFAULT_AI_ROUTING, ENV),
    "qwen37"
  );
  assert.strictEqual(DEFAULT_AI_ROUTING.lunaFallback, true);
  assert.strictEqual(DEFAULT_AI_ROUTING.requireZdr, true);
});

await check("routing resolver rejects malformed values field by field", () => {
  const resolved = resolveAiRouting({
    coachModel: "not-a-model",
    mealModel: "qwen37",
    meal: "gemini",
    requireZdr: false,
  });
  assert.strictEqual(resolved.coachModel, "qwen4");
  assert.strictEqual(resolved.mealModel, "qwen37");
  assert.strictEqual(resolved.meal, "gemini");
  assert.strictEqual(resolved.requireZdr, false);
  assert.deepStrictEqual(resolveAiRouting(null), DEFAULT_AI_ROUTING);
});

await check("reviewed Qwen4 provider allowlist, env override wins", () => {
  assert.deepStrictEqual(providersForModel("qwen4", {}), [
    "featherless/bf16",
    "modal/fp8",
    "primeintellect/fp8",
  ]);
  assert.deepStrictEqual(providersForModel("luna", {}), ["openai"]);
  assert.deepStrictEqual(
    providersForModel("qwen4", { OPENROUTER_QWEN4_PROVIDERS: "modal/fp8" }),
    ["modal/fp8"]
  );
});

await check("request body pins providers, ZDR, no fallbacks, reasoning off", () => {
  const body = buildOpenRouterBody(
    {
      job: "meal",
      model: "qwen4",
      system: "sys",
      messages: [{ role: "user", content: "hi" }],
      json: true,
      jsonSchema: {
        name: "x",
        schema: { type: "object", properties: {}, required: [] },
      },
      temperature: 0,
      seed: 42,
      maxTokens: 1500,
      timeoutMs: 1000,
      env: ENV,
    },
    false
  );
  assert.strictEqual(body.model, "qwen/qwen4-35b-a3b");
  assert.deepStrictEqual(body.provider.only, [
    "featherless/bf16",
    "modal/fp8",
    "primeintellect/fp8",
  ]);
  assert.deepStrictEqual(body.provider.order, body.provider.only);
  assert.strictEqual(body.provider.allow_fallbacks, false);
  assert.strictEqual(body.provider.require_parameters, true);
  assert.strictEqual(body.provider.data_collection, "deny");
  assert.strictEqual(body.provider.zdr, true);
  assert.deepStrictEqual(body.reasoning, { effort: "none", exclude: true });
  assert.strictEqual(body.temperature, 0);
  assert.strictEqual(body.seed, 42);
  assert.strictEqual(body.response_format.type, "json_schema");
  assert.strictEqual(body.response_format.json_schema.strict, true);
});

await check("Luna body omits temperature the pinned endpoint rejects", () => {
  const body = buildOpenRouterBody(
    {
      job: "fallback",
      model: "luna",
      system: "sys",
      messages: [{ role: "user", content: "hi" }],
      temperature: 0.55,
      maxTokens: 100,
      timeoutMs: 1000,
      env: ENV,
    },
    false
  );
  assert.strictEqual(body.model, "openai/gpt-6-luna");
  assert.strictEqual("temperature" in body, false);
  assert.deepStrictEqual(body.provider.only, ["openai"]);
  assert.strictEqual(body.service_tier, "default");
});

await check("absent job key disables the lane, shared key never used", async () => {
  let calls = 0;
  const fetchFn = async () => {
    calls += 1;
    return jsonResponse("hi");
  };
  const res = await completeOpenRouter({
    job: "coach",
    model: "qwen4",
    system: "sys",
    messages: [{ role: "user", content: "hi" }],
    maxTokens: 10,
    timeoutMs: 1000,
    env: { OPENROUTER_API_KEY: "shared-key-must-not-be-used" },
    fetchFn,
  });
  assert.strictEqual(res, null);
  assert.strictEqual(calls, 0);
  assert.strictEqual(
    openRouterLaneConfigured("coach", DEFAULT_AI_ROUTING, {
      OPENROUTER_API_KEY: "shared",
    }),
    false
  );
});

await check("kill switch disables every lane without a fetch", async () => {
  let calls = 0;
  const res = await completeOpenRouterLadder({
    job: "plan",
    system: "sys",
    messages: [{ role: "user", content: "hi" }],
    maxTokens: 10,
    timeoutMs: 1000,
    env: { ...ENV, OPENROUTER_DISABLED: "1" },
    fetchFn: async () => {
      calls += 1;
      return jsonResponse("{}");
    },
    validate: (t) => t,
  });
  assert.strictEqual(res, null);
  assert.strictEqual(calls, 0);
});

await check("each job uses its own key", async () => {
  const seen = [];
  const fetchFn = async (url, init) => {
    seen.push(init.headers.Authorization);
    return jsonResponse("ok");
  };
  for (const job of ["coach", "plan", "meal", "max", "fallback"]) {
    const res = await completeOpenRouter({
      job,
      model: job === "fallback" ? "luna" : job === "max" ? "qwen37" : "qwen4",
      system: "sys",
      messages: [{ role: "user", content: "hi" }],
      maxTokens: 10,
      timeoutMs: 1000,
      env: ENV,
      fetchFn,
    });
    assert.strictEqual(res.text, "ok");
  }
  assert.deepStrictEqual(seen, [
    "Bearer coach-test-key",
    "Bearer plan-test-key",
    "Bearer meal-test-key",
    "Bearer max-test-key",
    "Bearer fallback-test-key",
  ]);
});

await check("invalid primary output gets one repair, then Luna", async () => {
  const models = [];
  let n = 0;
  const fetchFn = async (url, init) => {
    const body = JSON.parse(init.body);
    models.push(body.model);
    n += 1;
    return jsonResponse(n < 3 ? "not json" : '{"ok":true}');
  };
  const res = await completeOpenRouterLadder({
    job: "meal",
    system: "sys",
    messages: [{ role: "user", content: "hi" }],
    json: true,
    temperature: 0,
    maxTokens: 100,
    timeoutMs: 1000,
    deadline: Date.now() + 30_000,
    env: ENV,
    fetchFn,
    validate: (t) => {
      try {
        const parsed = JSON.parse(t);
        return parsed.ok ? parsed : null;
      } catch {
        return null;
      }
    },
  });
  assert.deepStrictEqual(models, [
    "qwen/qwen4-35b-a3b",
    "qwen/qwen4-35b-a3b",
    "openai/gpt-6-luna",
  ]);
  assert.strictEqual(res.model, "openai/gpt-6-luna");
});

await check("primary failure falls to Luna, total failure returns null for Gemini", async () => {
  const models = [];
  const fetchFn = async (url, init) => {
    models.push(JSON.parse(init.body).model);
    return new Response("no", { status: 503 });
  };
  const res = await completeOpenRouterLadder({
    job: "coach",
    system: "sys",
    messages: [{ role: "user", content: "hi" }],
    maxTokens: 100,
    timeoutMs: 1000,
    env: ENV,
    fetchFn,
    validate: (t) => t,
  });
  assert.strictEqual(res, null);
  assert.deepStrictEqual(models, ["qwen/qwen4-35b-a3b", "openai/gpt-6-luna"]);
});

await check("meal image part shape reaches the request", async () => {
  let sent = null;
  const fetchFn = async (url, init) => {
    sent = JSON.parse(init.body);
    return jsonResponse('{"isFood":false,"items":[],"uncertainty":""}');
  };
  await completeOpenRouterLadder({
    job: "meal",
    system: "sys",
    messages: [
      {
        role: "user",
        content: [
          {
            type: "image_url",
            image_url: { url: "data:image/jpeg;base64,AAAA" },
          },
          { type: "text", text: "identify" },
        ],
      },
    ],
    json: true,
    temperature: 0,
    maxTokens: 100,
    timeoutMs: 1000,
    env: ENV,
    fetchFn,
    validate: (t) => JSON.parse(t),
  });
  assert.strictEqual(sent.messages[1].content[0].type, "image_url");
  assert.ok(sent.messages[1].content[0].image_url.url.startsWith("data:image/jpeg;base64,"));
});

await check("streaming forwards content, ignores reasoning, Luna on no token", async () => {
  const sse = (events) =>
    new Response(events.map((e) => `data: ${JSON.stringify(e)}\n\n`).join("") + "data: [DONE]\n\n", {
      status: 200,
      headers: { "Content-Type": "text/event-stream" },
    });
  let n = 0;
  const fetchFn = async () => {
    n += 1;
    if (n === 1) return new Response("down", { status: 503 });
    return sse([
      { choices: [{ delta: { reasoning: "secret thinking" } }] },
      { choices: [{ delta: { content: "Hel" } }], provider: "OpenAI" },
      { choices: [{ delta: { content: "lo" } }] },
      { choices: [], usage: { prompt_tokens: 10, completion_tokens: 2 } },
    ]);
  };
  const stream = await openOpenRouterStream({
    job: "coach",
    system: "sys",
    messages: [{ role: "user", content: "hi" }],
    temperature: 0.55,
    maxTokens: 100,
    timeoutMs: 5000,
    firstTokenTimeoutMs: 1000,
    env: ENV,
    fetchFn,
  });
  assert.strictEqual(stream.model, "openai/gpt-6-luna");
  assert.strictEqual(stream.firstText, "Hel");
  assert.strictEqual(await stream.nextDelta(), "lo");
  assert.strictEqual(await stream.nextDelta(), null);
});

await check("daily attempt guard blocks after the cap", async () => {
  let calls = 0;
  const fetchFn = async () => {
    calls += 1;
    return jsonResponse("ok");
  };
  const opts = {
    job: "coach",
    model: "qwen4",
    system: "sys",
    messages: [{ role: "user", content: "hi" }],
    maxTokens: 10,
    timeoutMs: 1000,
    env: { ...ENV, OPENROUTER_DAILY_ATTEMPT_CAP: "2" },
    fetchFn,
  };
  assert.ok(await completeOpenRouter(opts));
  assert.ok(await completeOpenRouter(opts));
  assert.strictEqual(await completeOpenRouter(opts), null);
  assert.strictEqual(calls, 2);
});

await check("Max fallback is Qwen3.7 on its own key, no Luna, ZDR relaxed only there", async () => {
  const seen = [];
  const sse = new Response(
    'data: {"choices":[{"delta":{"content":"Hi from Max"}}],"provider":"Alibaba"}\n\ndata: [DONE]\n\n',
    { status: 200, headers: { "Content-Type": "text/event-stream" } }
  );
  const fetchFn = async (url, init) => {
    seen.push({
      auth: init.headers.Authorization,
      body: JSON.parse(init.body),
    });
    return sse;
  };
  const stream = await openOpenRouterStream({
    job: "max",
    routing: { ...DEFAULT_AI_ROUTING, requireZdr: false },
    system: "sys",
    messages: [{ role: "user", content: "hi" }],
    temperature: 0.4,
    maxTokens: 1024,
    timeoutMs: 5000,
    firstTokenTimeoutMs: 1000,
    allowLunaFallback: false,
    env: ENV,
    fetchFn,
  });
  assert.strictEqual(stream.model, "qwen/qwen3.7-flash");
  assert.strictEqual(stream.firstText, "Hi from Max");
  assert.strictEqual(seen.length, 1);
  assert.strictEqual(seen[0].auth, "Bearer max-test-key");
  assert.deepStrictEqual(seen[0].body.provider.only, ["alibaba"]);
  assert.strictEqual(seen[0].body.provider.zdr, false);
  assert.strictEqual(seen[0].body.provider.allow_fallbacks, false);
  assert.strictEqual("data_collection" in seen[0].body.provider, false);
  assert.deepStrictEqual(seen[0].body.reasoning, {
    enabled: false,
    exclude: true,
  });
  assert.strictEqual(seen[0].body.temperature, 0.4);
  assert.strictEqual(seen[0].body.max_tokens, 1024);
});

await check("face route never touches OpenRouter, Max is Gemini first", () => {
  const score = readFileSync(
    new URL("../src/app/api/score-ai/route.ts", import.meta.url),
    "utf8"
  );
  assert.ok(!/openrouter/i.test(score), "score-ai must not reference OpenRouter");
  const support = readFileSync(
    new URL("../src/app/api/support/route.ts", import.meta.url),
    "utf8"
  );
  assert.ok(support.includes("streamCoachReply"));
  assert.ok(support.includes("streamMaxReply"));
  const maxHelper = support.slice(
    support.indexOf("async function streamMaxReply"),
    support.indexOf("async function askMaxReply")
  );
  // Gemini attempt is awaited before the OpenRouter stream opens.
  assert.ok(
    maxHelper.indexOf("await streamReply") <
      maxHelper.indexOf("await openOpenRouterStream")
  );
  assert.ok(maxHelper.includes("allowLunaFallback: false"));
  assert.ok(maxHelper.includes("maxTokens: 1024"));
});

await check("routes wire Qwen4 ladder before Gemini", () => {
  const read = (path) =>
    readFileSync(new URL(`../${path}`, import.meta.url), "utf8");
  for (const path of [
    "src/app/api/coach/route.ts",
    "src/app/api/plan-ai/route.ts",
    "src/app/api/plan/route.ts",
    "src/app/api/weekly-plan/route.ts",
    "src/app/api/meal-ai/route.ts",
  ]) {
    const source = read(path);
    assert.ok(source.includes("aiRoutingForLane"), path);
    assert.ok(
      source.includes("completeOpenRouterLadder") ||
        source.includes("openOpenRouterStream"),
      path
    );
  }
  const providers = read("src/lib/ai-providers.ts");
  assert.ok(!providers.includes("process.env.OPENROUTER_API_KEY"));
});

console.log(`\n${passed} openrouter checks passed`);
