export const AUTO_COMPACT_MIN_STEP = 10;
export const AUTO_COMPACT_MAX_THRESHOLD = 95;

export type AutoCompactMark = { sessionId: string; percent: number } | null;

type UsageLike = { estimatedTotal: number; limit: number } | null;

export function contextPercent(usage: UsageLike): number {
  if (!usage || usage.limit <= 0) return 0;
  return Math.round((usage.estimatedTotal / usage.limit) * 100);
}

export function normalizeThreshold(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(AUTO_COMPACT_MAX_THRESHOLD, Math.max(0, Math.round(value)));
}

export function shouldAutoCompact(params: {
  sessionId: string | null;
  running: boolean;
  percent: number;
  threshold: number;
  last: AutoCompactMark;
}): boolean {
  const threshold = normalizeThreshold(params.threshold);
  if (!params.sessionId || params.running || threshold <= 0) return false;
  if (params.percent < threshold) return false;
  const last = params.last;
  if (
    last &&
    last.sessionId === params.sessionId &&
    params.percent - last.percent < AUTO_COMPACT_MIN_STEP
  ) {
    return false;
  }
  return true;
}
