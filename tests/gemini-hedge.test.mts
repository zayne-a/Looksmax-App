// @ts-nocheck
/** NativeMode-style hedged Gemini race, mock-only (zero quota).
 * Run: node tests/gemini-hedge.test.mts */
import assert from "node:assert";
import {
  dedupeKeys,
  hedgedAttempts,
  parseKeyPool,
} from "../src/lib/gemini-hedge.ts";

let passed = 0;
const check = async (name, fn) => {
  await fn();
  passed += 1;
  console.log(`ok - ${name}`);
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await check("key pools dedupe duplicates and accept newline pools", () => {
  assert.deepStrictEqual(dedupeKeys([" a ", "b", "a", ""]), ["a", "b"]);
  assert.deepStrictEqual(parseKeyPool("a,b\na", "c"), ["a", "b"]);
  assert.deepStrictEqual(parseKeyPool("", " c "), ["c"]);
});

await check("fast valid first attempt starts no hedge", async () => {
  let starts = 0;
  const result = await hedgedAttempts(
    [0, 1].map((keyIndex) => ({
      keyIndex,
      model: "flash",
      run: async () => {
        starts += 1;
        return { ok: true, value: keyIndex };
      },
    })),
    { staggerMs: 20, deadline: Date.now() + 1000 }
  );
  assert.strictEqual(result.winner.value, 0);
  assert.strictEqual(starts, 1);
});

await check("slow first attempt hedges, winner aborts loser", async () => {
  let loserAborted = false;
  const result = await hedgedAttempts(
    [
      {
        keyIndex: 0,
        model: "flash",
        run: (signal) =>
          new Promise((resolve) => {
            signal.addEventListener("abort", () => {
              loserAborted = true;
              resolve({ ok: false, error: "aborted" });
            });
          }),
      },
      {
        keyIndex: 1,
        model: "flash",
        run: async () => ({ ok: true, value: "second" }),
      },
    ],
    { staggerMs: 10, deadline: Date.now() + 1000 }
  );
  assert.strictEqual(result.winner.value, "second");
  assert.strictEqual(result.started, 2);
  await wait(0);
  assert.strictEqual(loserAborted, true);
});

await check("quality-gate failure launches next key immediately", async () => {
  const t0 = Date.now();
  const result = await hedgedAttempts(
    [
      {
        keyIndex: 0,
        model: "flash",
        run: async () => ({ ok: false, error: "invalid-output" }),
      },
      {
        keyIndex: 1,
        model: "flash",
        run: async () => ({ ok: true, value: "valid" }),
      },
    ],
    { staggerMs: 500, deadline: Date.now() + 1000 }
  );
  assert.strictEqual(result.winner.value, "valid");
  assert.ok(Date.now() - t0 < 200);
  assert.strictEqual(result.failures[0].failure.error, "invalid-output");
});

await check("all failures return classified failures, no fake winner", async () => {
  const seen = [];
  const result = await hedgedAttempts(
    [0, 1].map((keyIndex) => ({
      keyIndex,
      model: "flash",
      run: async () => ({
        ok: false,
        quota: keyIndex === 0,
        fatal: keyIndex === 1,
        error: `gemini ${keyIndex === 0 ? 429 : 403}`,
      }),
    })),
    {
      staggerMs: 5,
      deadline: Date.now() + 1000,
      onFailure: (attempt, failure) => seen.push([attempt.keyIndex, failure]),
    }
  );
  assert.strictEqual(result.winner, null);
  assert.strictEqual(result.failures.length, 2);
  assert.strictEqual(seen.length, 2);
});

console.log(`\n${passed} gemini-hedge checks passed`);
