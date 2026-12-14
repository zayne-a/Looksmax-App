// Meal AI key and model selection.
//
// Dedicated meal keys always win. Until they are configured, Zayne's
// order is to borrow exactly ONE existing main-pool key: the last
// deduped key, deterministically, so meal traffic can affect at most
// one face-scan project instead of rotating through the whole pool.
// The smartest model in the current Gemini routing leads; the older
// Flash model is only a failure fallback on that same key.

import { parseKeyPool } from "./gemini-hedge.ts";

// 2026-12-14 live probe: 3.8 rejects minimal thinking (HTTP 400)
// and 503s under demand; 3-flash-preview answers vision in 6-9s.
export const MEAL_LEAD_MODEL = "gemini-3-flash-preview";
export const MEAL_FALLBACK_MODEL = "gemini-3.6-flash";

export interface MealKeySelection {
  keys: string[];
  source: "dedicated" | "shared-one" | "none";
}

export function selectMealKeys(
  env: Record<string, string | undefined>
): MealKeySelection {
  const dedicated = parseKeyPool(
    env.MEAL_GEMINI_API_KEYS,
    env.MEAL_GEMINI_API_KEY
  );
  if (dedicated.length > 0) return { keys: dedicated, source: "dedicated" };

  const main = parseKeyPool(env.GEMINI_API_KEYS, env.GEMINI_API_KEY);
  if (main.length === 0) return { keys: [], source: "none" };
  return { keys: [main[main.length - 1]], source: "shared-one" };
}
