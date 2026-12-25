/**
 * Real scoring executors behind one contract (2026-12-25).
 * Switching engine is config only: every executor takes the same
 * input and returns the same result shape, so logging, rollback,
 * idempotency and the phone never change when the engine does.
 *
 *  - hybrid-v6: provider criteria + geometry assembly (route)
 *  - ai-gemini-full / ai-paid-provider: provider overall, here
 *  - automated-v1: geometry-only assembly, here, guardrailed by
 *    the router (max 5% until approved, never silent default)
 */
import { applyFullAiTraitCaps, calibrateFullAiPsl } from "./score-calibration.ts";
import type { EngineId } from "./scoring-engine.ts";

export interface ExecutorInput {
  geometry: Record<string, unknown> | null;
  /** Provider overall PSL /8 (full AI only). */
  rawOverall: number | null;
  model: string;
  /** Provider criteria for deterministic trait caps (full AI). */
  criteria?: Record<string, { score: number | null } | undefined>;
}

export interface ExecutorOutput {
  engine: EngineId;
  /** Final PSL /8, no floor. */
  finalPsl: number | null;
  /** Transparent assembly record stored with the scan. */
  record: Record<string, unknown>;
}

export interface ScoringExecutor {
  id: EngineId;
  /** True when a provider call must run before assembly. */
  needsProvider: boolean;
  assemble(input: ExecutorInput): ExecutorOutput;
}

export const fullAiExecutor = (id: EngineId): ScoringExecutor => ({
  id,
  needsProvider: true,
  assemble({ rawOverall, model, criteria }) {
    const calibrated = calibrateFullAiPsl(rawOverall, model);
    const finalPsl = criteria
      ? applyFullAiTraitCaps(calibrated, criteria)
      : calibrated;
    return {
      engine: id,
      finalPsl,
      record: {
        rawOverall,
        calibratedOverall: finalPsl,
        calibrationVersion: "full-ai-v9-harsh",
        traitCapped: finalPsl !== calibrated,
      },
    };
  },
});

/** Full automated: deterministic geometry only. Uses the native
 *  geometry PSL (pslScore/1.25, /8) when sent, else the bucket
 *  composite mapped through the frozen structure calibration.
 *  No AI criteria are invented: unmeasured traits stay null. */
export const automatedExecutor: ScoringExecutor = {
  id: "automated-v1",
  needsProvider: false,
  assemble({ geometry }) {
    const num = (v: unknown) =>
      typeof v === "number" && Number.isFinite(v) ? v : null;
    const geoPsl = geometry ? num(geometry.geometryPsl) : null;
    if (geoPsl !== null) {
      const finalPsl = Math.round(Math.min(8, Math.max(0, geoPsl)) * 100) / 100;
      return {
        engine: "automated-v1",
        finalPsl,
        record: { source: "geometryPsl", rawOverall: geoPsl, calibratedOverall: finalPsl },
      };
    }
    const h = geometry ? num(geometry.harmony) : null;
    const d = geometry ? num(geometry.dimorphism) : null;
    const def = geometry ? num(geometry.definition) : null;
    if (h === null || d === null || def === null) {
      return { engine: "automated-v1", finalPsl: null, record: { source: "missing-geometry" } };
    }
    const raw = 0.4 * h + 0.3 * d + 0.3 * def;
    const finalPsl =
      Math.round(Math.min(8, Math.max(0, -17.5796 + 0.334 * raw)) * 100) / 100;
    return {
      engine: "automated-v1",
      finalPsl,
      record: { source: "buckets", rawComposite: Math.round(raw * 10) / 10, calibratedOverall: finalPsl },
    };
  },
};

/** Hybrid assembly lives in the route (geometry helpers); this
 *  descriptor keeps the registry complete and honest. */
export const hybridExecutor: ScoringExecutor = {
  id: "hybrid-v6",
  needsProvider: true,
  assemble() {
    throw new Error("hybrid assembly runs in score-ai route");
  },
};

export const EXECUTORS: Record<EngineId, ScoringExecutor> = {
  "hybrid-v6": hybridExecutor,
  "automated-v1": automatedExecutor,
  "ai-gemini-full": fullAiExecutor("ai-gemini-full"),
  "ai-paid-provider": fullAiExecutor("ai-paid-provider"),
};

export function getExecutor(id: EngineId): ScoringExecutor {
  return EXECUTORS[id];
}
