type UsageLike = { estimatedTotal: number; limit: number } | null;

export function formatTokenCount(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "0";
  if (value >= 1_000_000) {
    const millions = value / 1_000_000;
    const text = Number.isInteger(millions) ? String(millions) : millions.toFixed(1);
    return `${text.replace(/\.0$/, "")}M`;
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  }
  return String(Math.round(value));
}

export function formatContextUsage(usage: UsageLike): string {
  if (!usage || usage.limit <= 0) return "";
  const percent = Math.round((usage.estimatedTotal / usage.limit) * 100);
  return `${formatTokenCount(usage.estimatedTotal)}/${formatTokenCount(usage.limit)} ${percent}%`;
}
