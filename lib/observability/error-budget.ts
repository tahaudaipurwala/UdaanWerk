const WINDOW_MS = 15 * 60 * 1000;
const samples: Array<{ ts: number; is5xx: boolean }> = [];

export function recordHttpOutcome(status: number, now = Date.now()): void {
  samples.push({ ts: now, is5xx: status >= 500 });
  const cutoff = now - WINDOW_MS;
  while (samples.length > 0 && samples[0]!.ts < cutoff) {
    samples.shift();
  }
}

export function getFiveXxRate(now = Date.now()): number {
  const cutoff = now - WINDOW_MS;
  const recent = samples.filter((s) => s.ts >= cutoff);
  if (recent.length === 0) return 0;
  const errors = recent.filter((s) => s.is5xx).length;
  return errors / recent.length;
}

/**
 * If 5xx rate exceeds 1% over 15 minutes, auto-disable the RetryController's
 * second retry to shed LLM load.
 */
export function shouldDisableSecondRetry(now = Date.now()): boolean {
  return getFiveXxRate(now) > 0.01;
}
