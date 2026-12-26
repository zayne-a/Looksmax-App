import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

import {
  CHAT_STREAM_PROTOCOL,
  COACH_STAGE_ORDER,
  MAX_STAGE_ORDER,
  encodeChatStreamEvent,
  parseChatStreamEvent,
} from "../src/lib/chat-stream-protocol.ts";

let passed = 0;
function check(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`ok ${name}`);
}

check("protocol encodes one JSON event per line", () => {
  assert.equal(CHAT_STREAM_PROTOCOL, "ndjson-v1");
  const wire = [
    encodeChatStreamEvent({ type: "stage", stage: "received" }),
    encodeChatStreamEvent({ type: "delta", text: "Hello\nCoach" }),
    encodeChatStreamEvent({ type: "done" }),
  ].join("");
  const lines = wire.trimEnd().split("\n");
  assert.equal(lines.length, 3);
  assert.deepEqual(parseChatStreamEvent(lines[1]), {
    type: "delta",
    text: "Hello\nCoach",
  });
});

check("parser rejects junk and fake stages", () => {
  assert.equal(parseChatStreamEvent("not json"), null);
  assert.equal(parseChatStreamEvent('{"type":"stage","stage":"thinking"}'), null);
  assert.equal(parseChatStreamEvent('{"type":"delta","text":42}'), null);
  assert.deepEqual(
    parseChatStreamEvent('{"type":"error","code":"coach_premium","message":"No"}'),
    { type: "error", code: "coach_premium", message: "No" }
  );
});

check("stage order is truthful and identity separated", () => {
  assert.deepEqual(COACH_STAGE_ORDER, [
    "received",
    "checking_tasks",
    "reading_plan",
    "writing",
  ]);
  assert.deepEqual(MAX_STAGE_ORDER, ["received", "checking_guide", "writing"]);
  assert.equal(MAX_STAGE_ORDER.includes("checking_tasks" as never), false);
  assert.equal(MAX_STAGE_ORDER.includes("reading_plan" as never), false);
});

check("route emits stages at real phases and keeps raw compatibility", () => {
  const route = readFileSync("src/app/api/support/route.ts", "utf8");
  assert.ok(route.includes('body.protocol === CHAT_STREAM_PROTOCOL'));
  assert.ok(route.includes('responder.stage("received")'));
  assert.ok(route.indexOf('responder?.stage("checking_tasks")') < route.indexOf("parseCoachSnapshot(body.coachSnapshot)"));
  assert.ok(route.indexOf('responder?.stage("reading_plan")') < route.indexOf("buildCoachContext(admin, userId, snapshot)"));
  assert.ok(route.includes('responder?.stage("checking_guide")'));
  assert.ok(route.includes('"application/x-ndjson; charset=utf-8"'));
  assert.ok(route.includes('"Content-Type": "text/plain; charset=utf-8"'));
  assert.ok(route.includes("req.signal"));
});

console.log(`${passed} checks passed`);
