// NativeMode-style hedged Gemini attempts, adapted for MewMax.
//
// One healthy key starts immediately. If it has not produced a
// quality-gated result after the stagger, the next distinct-account
// key joins; the first valid result wins and every loser is aborted.
// Fast failures launch the next attempt immediately instead of waiting
// for the stagger. This trades a bounded amount of extra free-tier
// quota for much lower tail latency when a key/model hangs.

export interface HedgeFailure {
  quota?: boolean;
  fatal?: boolean;
  capacity?: boolean;
  timedOut?: boolean;
  error: string;
}

export type HedgeOutcome<T> =
  | { ok: true; value: T }
  | ({ ok: false } & HedgeFailure);

export interface HedgeAttempt<T> {
  keyIndex: number;
  model: string;
  run: (signal: AbortSignal) => Promise<HedgeOutcome<T>>;
}

export interface HedgeResult<T> {
  winner: { attempt: HedgeAttempt<T>; value: T } | null;
  failures: { attempt: HedgeAttempt<T>; failure: HedgeFailure }[];
  started: number;
}

/** Dedupe a key pool while preserving order. Duplicate strings cannot
 *  be distinct Google projects, so racing them would only burn quota. */
export function dedupeKeys(keys: string[]): string[] {
  return [...new Set(keys.map((k) => k.trim()).filter(Boolean))];
}

export function parseKeyPool(
  pool: string | undefined,
  single: string | undefined
): string[] {
  const keys = dedupeKeys((pool ?? "").split(/[,\n]/));
  if (keys.length > 0) return keys;
  return dedupeKeys(single ? [single] : []);
}

export async function hedgedAttempts<T>(
  attempts: HedgeAttempt<T>[],
  options: {
    staggerMs: number;
    deadline: number;
    onFailure?: (attempt: HedgeAttempt<T>, failure: HedgeFailure) => void;
  }
): Promise<HedgeResult<T>> {
  const failures: HedgeResult<T>["failures"] = [];
  if (attempts.length === 0) return { winner: null, failures, started: 0 };

  return await new Promise<HedgeResult<T>>((resolve) => {
    const controller = new AbortController();
    let next = 0;
    let active = 0;
    let settled = 0;
    let started = 0;
    let done = false;
    let staggerTimer: ReturnType<typeof setTimeout> | undefined;

    const finish = (winner: HedgeResult<T>["winner"]) => {
      if (done) return;
      done = true;
      if (staggerTimer) clearTimeout(staggerTimer);
      controller.abort();
      resolve({ winner, failures, started });
    };

    const scheduleNext = () => {
      if (done || next >= attempts.length || staggerTimer) return;
      staggerTimer = setTimeout(() => {
        staggerTimer = undefined;
        launch();
      }, Math.max(0, options.staggerMs));
    };

    const launch = () => {
      if (done || next >= attempts.length) return;
      if (Date.now() >= options.deadline) {
        if (active === 0) finish(null);
        return;
      }
      const attempt = attempts[next++];
      started += 1;
      active += 1;
      void attempt
        .run(controller.signal)
        .catch((err): HedgeOutcome<T> => ({
          ok: false,
          error:
            err instanceof Error && err.name === "AbortError"
              ? "aborted"
              : err instanceof Error
                ? err.message
                : "fetch failed",
        }))
        .then((outcome) => {
          active -= 1;
          settled += 1;
          if (done) return;
          if (outcome.ok) {
            finish({ attempt, value: outcome.value });
            return;
          }
          const { ok: _ok, ...failure } = outcome;
          failures.push({ attempt, failure });
          options.onFailure?.(attempt, failure);
          if (next < attempts.length && Date.now() < options.deadline) {
            // A fast failure should not leave the request idle until
            // the next stagger tick. If another attempt is already
            // running, keep the normal stagger for the following key.
            if (active === 0) {
              if (staggerTimer) clearTimeout(staggerTimer);
              staggerTimer = undefined;
              launch();
            } else {
              scheduleNext();
            }
            return;
          }
          if (settled >= attempts.length || active === 0) finish(null);
        });
      scheduleNext();
    };

    launch();
  });
}
