/**
 * Provider abstraction for MewMax vision benchmark + future routing.
 *
 * Production remains Gemini Flash. This module does not read keys and
 * makes no network calls. It defines one canonical request/result so
 * Gemini Flash, GPT Luna and GPT Terra can be benchmarked on identical
 * photos, prompts, quality gates and deterministic assembly.
 *
 * Face rule: a provider never returns final PSL. It returns only the
 * soft-slice criteria; MewMax capped-slice assembly remains identical.
 * Meal rule: a provider only identifies foods/grams or transcribes a
 * label; deterministic nutrition maths remains identical.
 */
import type { VisionProviderId, VisionTask } from "./vision-routing";

export const BENCHMARK_PROMPT_VERSION = "mewmax-vision-benchmark-v1";

export interface VisionImage {
  mimeType: "image/jpeg" | "image/png" | "image/webp";
  base64: string;
  role: "front" | "side" | "meal" | "label";
}

export interface CanonicalVisionRequest {
  task: VisionTask;
  promptVersion: string;
  system: string;
  userText: string;
  images: VisionImage[];
  temperature: number;
  maxOutputTokens: number;
  /** Gemini-only speed setting; ignored by OpenAI builder. */
  thinkingLevel?: "minimal";
}

export interface CanonicalVisionResult {
  provider: VisionProviderId;
  model: string;
  text: string;
  latencyMs: number;
  inputTokens: number | null;
  cachedInputTokens: number | null;
  outputTokens: number | null;
}

export interface VisionProviderAdapter {
  id: VisionProviderId;
  buildRequest(
    request: CanonicalVisionRequest,
    apiKey: string
  ): { url: string; init: RequestInit };
  parseResponse(
    body: unknown,
    latencyMs: number
  ): CanonicalVisionResult | null;
}

function geminiText(body: unknown): string {
  const candidates = (body as { candidates?: unknown })?.candidates;
  if (!Array.isArray(candidates)) return "";
  const parts = (candidates[0] as { content?: { parts?: unknown } })?.content
    ?.parts;
  if (!Array.isArray(parts)) return "";
  return parts
    .map((part) => {
      const text = (part as { text?: unknown })?.text;
      return typeof text === "string" ? text : "";
    })
    .join("");
}

function usageNumber(body: unknown, path: string[]): number | null {
  let value: unknown = body;
  for (const key of path) {
    if (typeof value !== "object" || value === null) return null;
    value = (value as Record<string, unknown>)[key];
  }
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export const geminiFlashAdapter: VisionProviderAdapter = {
  id: "gemini-3.6-flash",
  buildRequest(request, apiKey) {
    return {
      url: `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.6-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      init: {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: request.system }] },
          contents: [
            {
              role: "user",
              parts: [
                ...request.images.map((image) => ({
                  inlineData: {
                    mimeType: image.mimeType,
                    data: image.base64,
                  },
                })),
                { text: request.userText },
              ],
            },
          ],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: request.temperature,
            maxOutputTokens: request.maxOutputTokens,
            ...(request.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: request.thinkingLevel } }
              : {}),
          },
        }),
      },
    };
  },
  parseResponse(body, latencyMs) {
    const text = geminiText(body);
    if (!text.trim()) return null;
    return {
      provider: "gemini-3.6-flash",
      model: "gemini-3.6-flash",
      text,
      latencyMs,
      inputTokens: usageNumber(body, ["usageMetadata", "promptTokenCount"]),
      cachedInputTokens: usageNumber(body, [
        "usageMetadata",
        "cachedContentTokenCount",
      ]),
      outputTokens: usageNumber(body, [
        "usageMetadata",
        "candidatesTokenCount",
      ]),
    };
  },
};

function openAiAdapter(
  id: "gpt-6-luna" | "gpt-6.1-terra" | "gpt-6.2-sol"
): VisionProviderAdapter {
  return {
    id,
    buildRequest(request, apiKey) {
      // Benchmark harness only until keys + current API docs are
      // verified. Shape is deliberately isolated here so an API
      // change touches one adapter, never prompts or assembly.
      return {
        url: "https://api.openai.com/v1/chat/completions",
        init: {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: id,
            temperature: request.temperature,
            max_completion_tokens: request.maxOutputTokens,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: request.system },
              {
                role: "user",
                content: [
                  { type: "text", text: request.userText },
                  ...request.images.map((image) => ({
                    type: "image_url",
                    image_url: {
                      url: `data:${image.mimeType};base64,${image.base64}`,
                    },
                  })),
                ],
              },
            ],
          }),
        },
      };
    },
    parseResponse(body, latencyMs) {
      const choices = (body as { choices?: unknown })?.choices;
      if (!Array.isArray(choices)) return null;
      const content = (choices[0] as { message?: { content?: unknown } })
        ?.message?.content;
      if (typeof content !== "string" || !content.trim()) return null;
      return {
        provider: id,
        model: id,
        text: content,
        latencyMs,
        inputTokens: usageNumber(body, ["usage", "prompt_tokens"]),
        cachedInputTokens: usageNumber(body, [
          "usage",
          "prompt_tokens_details",
          "cached_tokens",
        ]),
        outputTokens: usageNumber(body, ["usage", "completion_tokens"]),
      };
    },
  };
}

export const VISION_ADAPTERS: Record<VisionProviderId, VisionProviderAdapter> =
  {
    "gemini-3.6-flash": geminiFlashAdapter,
    "gpt-6-luna": openAiAdapter("gpt-6-luna"),
    "gpt-6.1-terra": openAiAdapter("gpt-6.1-terra"),
    "gpt-6.2-sol": openAiAdapter("gpt-6.2-sol"),
  };

export interface BenchmarkRecord {
  subjectId: string;
  provider: VisionProviderId;
  split: "calibration" | "validation" | "locked_test";
  repeat: number;
  latencyMs: number;
  ok: boolean;
  /** Final deterministic PSL for face, estimated kcal for meal. */
  prediction: number | null;
  /** Human PSL for face, weighed kcal for meal. */
  truth: number | null;
  proteinPrediction?: number | null;
  proteinTruth?: number | null;
}

const mean = (values: number[]) =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

export function meanAbsoluteError(records: BenchmarkRecord[]): number | null {
  return mean(
    records
      .filter((r) => r.ok && r.prediction !== null && r.truth !== null)
      .map((r) => Math.abs((r.prediction as number) - (r.truth as number)))
  );
}

export function meanAbsolutePercentageError(
  records: BenchmarkRecord[],
  field: "prediction" | "proteinPrediction" = "prediction"
): number | null {
  const truthField = field === "prediction" ? "truth" : "proteinTruth";
  return mean(
    records
      .filter((r) => {
        const prediction = r[field];
        const truth = r[truthField];
        return (
          r.ok &&
          typeof prediction === "number" &&
          typeof truth === "number" &&
          truth > 0
        );
      })
      .map((r) =>
        Math.abs(
          ((r[field] as number) - (r[truthField] as number)) /
            (r[truthField] as number)
        )
      )
  );
}

function ranks(values: number[]): number[] {
  const sorted = values
    .map((value, index) => ({ value, index }))
    .sort((a, b) => a.value - b.value);
  const out = new Array<number>(values.length);
  for (let i = 0; i < sorted.length; ) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1].value === sorted[i].value) {
      j += 1;
    }
    const rank = (i + j) / 2 + 1;
    for (let k = i; k <= j; k += 1) out[sorted[k].index] = rank;
    i = j + 1;
  }
  return out;
}

export function spearman(records: BenchmarkRecord[]): number | null {
  const pairs = records.filter(
    (r) => r.ok && r.prediction !== null && r.truth !== null
  );
  if (pairs.length < 3) return null;
  const x = ranks(pairs.map((r) => r.prediction as number));
  const y = ranks(pairs.map((r) => r.truth as number));
  const mx = mean(x) as number;
  const my = mean(y) as number;
  let numerator = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < pairs.length; i += 1) {
    numerator += (x[i] - mx) * (y[i] - my);
    dx += (x[i] - mx) ** 2;
    dy += (y[i] - my) ** 2;
  }
  return dx > 0 && dy > 0 ? numerator / Math.sqrt(dx * dy) : null;
}

export function repeatability(records: BenchmarkRecord[]): {
  subjects: number;
  meanRange: number | null;
  maxRange: number | null;
  meanSd: number | null;
} {
  const bySubject = new Map<string, number[]>();
  for (const record of records) {
    if (!record.ok || record.prediction === null) continue;
    const values = bySubject.get(record.subjectId) ?? [];
    values.push(record.prediction);
    bySubject.set(record.subjectId, values);
  }
  const repeated = [...bySubject.values()].filter((v) => v.length >= 2);
  const ranges = repeated.map((v) => Math.max(...v) - Math.min(...v));
  const sds = repeated.map((v) => {
    const m = mean(v) as number;
    return Math.sqrt(mean(v.map((x) => (x - m) ** 2)) as number);
  });
  return {
    subjects: repeated.length,
    meanRange: mean(ranges),
    maxRange: ranges.length ? Math.max(...ranges) : null,
    meanSd: mean(sds),
  };
}

export function percentile(values: number[], p: number): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)
  );
  return sorted[index];
}

export interface ProviderBenchmarkSummary {
  provider: VisionProviderId;
  records: number;
  failureRate: number;
  mae: number | null;
  mape: number | null;
  proteinMape: number | null;
  spearman: number | null;
  repeatability: ReturnType<typeof repeatability>;
  latencyP50Ms: number | null;
  latencyP90Ms: number | null;
}

export function summariseBenchmark(
  records: BenchmarkRecord[],
  split: BenchmarkRecord["split"] = "locked_test"
): ProviderBenchmarkSummary[] {
  const providers = [...new Set(records.map((r) => r.provider))];
  return providers.map((provider) => {
    const rows = records.filter(
      (r) => r.provider === provider && r.split === split
    );
    return {
      provider,
      records: rows.length,
      failureRate: rows.length
        ? rows.filter((r) => !r.ok).length / rows.length
        : 1,
      mae: meanAbsoluteError(rows),
      mape: meanAbsolutePercentageError(rows),
      proteinMape: meanAbsolutePercentageError(rows, "proteinPrediction"),
      spearman: spearman(rows),
      repeatability: repeatability(rows),
      latencyP50Ms: percentile(
        rows.map((r) => r.latencyMs),
        50
      ),
      latencyP90Ms: percentile(
        rows.map((r) => r.latencyMs),
        90
      ),
    };
  });
}

/** Fit final = intercept + slope * raw on calibration rows only.
 *  Locked-test rows must never enter this function. */
export function fitLinearCalibration(
  rows: { raw: number; truth: number }[]
): { intercept: number; slope: number } | null {
  if (rows.length < 2) return null;
  const mx = mean(rows.map((r) => r.raw)) as number;
  const my = mean(rows.map((r) => r.truth)) as number;
  let numerator = 0;
  let denominator = 0;
  for (const row of rows) {
    numerator += (row.raw - mx) * (row.truth - my);
    denominator += (row.raw - mx) ** 2;
  }
  if (denominator === 0) return null;
  const slope = numerator / denominator;
  return { intercept: my - slope * mx, slope };
}
