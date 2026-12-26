/**
 * Framed chat streaming protocol for Coach and Max.
 *
 * Old clients keep raw reply text. New native clients opt in with
 * `protocol: "ndjson-v1"` and receive one JSON object per line.
 * Stage events are emitted only when the server reaches that real
 * phase: Coach checks the phone task snapshot, then reads plan and
 * scan context, then writes. Max never claims personal context; it
 * checks the support guide instead.
 */
export const CHAT_STREAM_PROTOCOL = "ndjson-v1" as const;

export type ChatStreamStage =
  | "received"
  | "checking_tasks"
  | "reading_plan"
  | "checking_guide"
  | "writing";

export type ChatStreamEvent =
  | { type: "stage"; stage: ChatStreamStage }
  | { type: "delta"; text: string }
  | { type: "done" }
  | { type: "error"; code: string; message: string };

const STAGES = new Set<ChatStreamStage>([
  "received",
  "checking_tasks",
  "reading_plan",
  "checking_guide",
  "writing",
]);

export function isChatStreamStage(value: unknown): value is ChatStreamStage {
  return typeof value === "string" && STAGES.has(value as ChatStreamStage);
}

export function encodeChatStreamEvent(event: ChatStreamEvent): string {
  return `${JSON.stringify(event)}\n`;
}

/** Parse one complete NDJSON line. Returns null for anything that is
 *  not a well-formed protocol event, so junk can never become a
 *  fake stage or reply delta. */
export function parseChatStreamEvent(line: string): ChatStreamEvent | null {
  let raw: unknown;
  try {
    raw = JSON.parse(line);
  } catch {
    return null;
  }
  if (!raw || typeof raw !== "object") return null;
  const event = raw as Record<string, unknown>;
  if (event.type === "stage" && isChatStreamStage(event.stage)) {
    return { type: "stage", stage: event.stage };
  }
  if (event.type === "delta" && typeof event.text === "string") {
    return { type: "delta", text: event.text };
  }
  if (event.type === "done") return { type: "done" };
  if (
    event.type === "error" &&
    typeof event.code === "string" &&
    typeof event.message === "string"
  ) {
    return { type: "error", code: event.code, message: event.message };
  }
  return null;
}

/** Coach stages in truthful order. Max replaces the personal stages
 *  with checking_guide; it has no scan, plan or task access. */
export const COACH_STAGE_ORDER: readonly ChatStreamStage[] = [
  "received",
  "checking_tasks",
  "reading_plan",
  "writing",
];

export const MAX_STAGE_ORDER: readonly ChatStreamStage[] = [
  "received",
  "checking_guide",
  "writing",
];
