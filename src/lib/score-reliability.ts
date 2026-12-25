/**
 * Scan reliability policy (2026-12-25). Pure helpers shared by the
 * score route and its tests. No photo content, keys or user data
 * ever pass through here: ids, sizes, models and error codes only.
 */

/** Hard cap: one scan request may spend at most two provider
 *  attempts. The old 8-key same-model race burned quota and turned
 *  one slow scan into many failures. */
export const MAX_PROVIDER_ATTEMPTS = 2;

/** Total base64 budget for front + side. Vercel rejects function
 *  request bodies above 4.5 MB before route code runs; 3.6M chars
 *  leaves room for JSON overhead and geometry. */
export const MAX_TOTAL_PHOTO_CHARS = 3_600_000;
export const MAX_FRONT_PHOTO_CHARS = 2_400_000;
export const MAX_SIDE_PHOTO_CHARS = 1_200_000;

export type ScanErrorCode =
  | "auth_missing"
  | "auth_invalid"
  | "auth_unavailable"
  | "bad_request"
  | "payload_too_large"
  | "provider_quota"
  | "provider_auth"
  | "provider_unavailable"
  | "provider_timeout"
  | "provider_bad_output"
  | "provider_error"
  | "deadline"
  | "no_keys"
  | "r2_unavailable"
  | "r2_fetch_failed";

export interface AttemptPlan {
  model: string;
  keyIndex: number;
}

/**
 * Attempt plan: primary model on the healthiest key, then ONE
 * fallback on a different model. The fallback key differs when the
 * pool allows it (quota/dead-key escape); with a single paid key
 * later, the same key carries the fallback model. Never more than
 * MAX_PROVIDER_ATTEMPTS, never the same model twice.
 */
export function buildAttemptPlan(
  primaryModel: string,
  fallbackModel: string,
  orderedKeyIndexes: number[]
): AttemptPlan[] {
  if (orderedKeyIndexes.length === 0) return [];
  const plan: AttemptPlan[] = [
    { model: primaryModel, keyIndex: orderedKeyIndexes[0] },
  ];
  if (fallbackModel !== primaryModel) {
    plan.push({
      model: fallbackModel,
      keyIndex: orderedKeyIndexes[1] ?? orderedKeyIndexes[0],
    });
  }
  return plan.slice(0, MAX_PROVIDER_ATTEMPTS);
}

/** Sanitise a client scan_request_id: short, safe charset only.
 *  Anything else becomes null and the server mints its own. */
export function sanitiseScanRequestId(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const id = raw.trim();
  if (id.length < 8 || id.length > 80) return null;
  return /^[A-Za-z0-9._-]+$/.test(id) ? id : null;
}

export function payloadTooLarge(frontChars: number, sideChars: number): boolean {
  return (
    frontChars > MAX_FRONT_PHOTO_CHARS ||
    sideChars > MAX_SIDE_PHOTO_CHARS ||
    frontChars + sideChars > MAX_TOTAL_PHOTO_CHARS
  );
}

/** Map a provider HTTP failure to a distinct, loggable code. The
 *  provider body is inspected for quota markers only and never
 *  logged or returned. */
export function providerErrorCode(status: number, body: string): ScanErrorCode {
  if (status === 429 || body.includes("RESOURCE_EXHAUSTED")) {
    return "provider_quota";
  }
  if (status === 401 || status === 403) return "provider_auth";
  if (status === 500 || status === 502 || status === 503 || status === 504) {
    return "provider_unavailable";
  }
  return "provider_error";
}

/** Gemini structured-output schema for the scoring reply. Mirrors
 *  the prompt shape exactly (reason first, then score) so prompt
 *  meaning and calibration are unchanged; the schema only stops
 *  malformed JSON from reaching the parser. */
export function scoringResponseSchema(includeRegions: boolean, fullAi = false): unknown {
  const entry = {
    type: "OBJECT",
    properties: {
      reason: { type: "STRING" },
      score: { type: "NUMBER", nullable: true },
    },
    required: ["reason", "score"],
  };
  const properties: Record<string, unknown> = {
    boneStructure: entry,
    facialLeanness: entry,
    skinQuality: entry,
    eyeArea: entry,
    hairFraming: entry,
    photoQuality: entry,
    potential: {
      type: "OBJECT",
      properties: {
        value: { type: "NUMBER", nullable: true },
        reason: { type: "STRING" },
        currentEstimate: { type: "NUMBER", nullable: true },
        headroom: { type: "NUMBER", nullable: true },
      },
      required: ["value", "reason", "currentEstimate", "headroom"],
    },
  };
  const required = [
    "boneStructure",
    "facialLeanness",
    "skinQuality",
    "eyeArea",
    "hairFraming",
    "photoQuality",
    "potential",
  ];
  if (fullAi) {
    // Complete AI scan: harmony is judged by the AI too, and the
    // AI returns its own overall PSL on the /8 scale.
    properties.harmony = entry;
    properties.overall = {
      type: "OBJECT",
      properties: {
        reason: { type: "STRING" },
        score: { type: "NUMBER", nullable: true },
      },
      required: ["reason", "score"],
    };
    required.push("harmony", "overall");
  }
  if (includeRegions) {
    properties.regions = {
      type: "OBJECT",
      properties: {
        eyes: entry,
        midface: entry,
        lowerThird: entry,
        upperThird: entry,
      },
      required: ["eyes", "midface", "lowerThird", "upperThird"],
    };
    required.push("regions");
  }
  return { type: "OBJECT", properties, required };
}
