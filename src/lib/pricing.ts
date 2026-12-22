export type UsageTokens = {
  input: number;
  output: number;
  cacheRead: number;
};

export type CostEstimate = {
  model: string;
  known: boolean;
  peak: boolean;
  cacheHit: number;
  cacheMiss: number;
  output: number;
  total: number;
};

type Rates = {
  hitOff: number;
  hitPeak: number;
  missOff: number;
  missPeak: number;
  outOff: number;
  outPeak: number;
};

const PER_MILLION = 1_000_000;

const RATES: Record<string, Rates> = {
  "deepseek-v4.1-flash": {
    hitOff: 0.003,
    hitPeak: 0.006,
    missOff: 0.15,
    missPeak: 0.3,
    outOff: 0.6,
    outPeak: 1.2,
  },
  "deepseek-v4-flash": {
    hitOff: 0.022,
    hitPeak: 0.044,
    missOff: 0.66,
    missPeak: 1.32,
    outOff: 1.98,
    outPeak: 3.96,
  },
};

export function normalizeModelName(model: string | null | undefined): string {
  const base = (model ?? "").split("/").pop() ?? "";
  return base
    .replace(/^@grt\//i, "")
    .replace(/:(free|paid)$/i, "")
    .replace(/-free$/i, "")
    .toLowerCase();
}

/** DeepSeek off-peak: 00:30-08:30 Beijing time (UTC+8). */
export function isOffPeak(date: Date = new Date()): boolean {
  const utc8 = new Date(date.getTime() + 8 * 60 * 60 * 1000);
  const minutes = utc8.getUTCHours() * 60 + utc8.getUTCMinutes();
  return minutes >= 30 && minutes < 510;
}

export function estimateCost(
  model: string | null | undefined,
  tokens: UsageTokens,
  date: Date = new Date(),
): CostEstimate {
  const key = normalizeModelName(model);
  const rates = RATES[key];
  const peak = !isOffPeak(date);
  if (!rates) {
    return {
      model: key,
      known: false,
      peak,
      cacheHit: 0,
      cacheMiss: 0,
      output: 0,
      total: 0,
    };
  }
  const hitRate = peak ? rates.hitPeak : rates.hitOff;
  const missRate = peak ? rates.missPeak : rates.missOff;
  const outRate = peak ? rates.outPeak : rates.outOff;
  const cacheHit = (Math.max(0, tokens.cacheRead) * hitRate) / PER_MILLION;
  const cacheMiss = (Math.max(0, tokens.input) * missRate) / PER_MILLION;
  const output = (Math.max(0, tokens.output) * outRate) / PER_MILLION;
  return {
    model: key,
    known: true,
    peak,
    cacheHit,
    cacheMiss,
    output,
    total: cacheHit + cacheMiss + output,
  };
}

export function formatUsd(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return "$0";
  if (value < 0.0001) return `$${value.toFixed(6)}`;
  return `$${value.toFixed(4)}`;
}

export function costTitle(cost: CostEstimate): string {
  if (!cost.known) return "Harga model ini belum ada di tabel";
  return [
    `Estimasi biaya ${cost.model} (${cost.peak ? "peak" : "off-peak"})`,
    `cache hit: ${formatUsd(cost.cacheHit)}`,
    `cache miss: ${formatUsd(cost.cacheMiss)}`,
    `output: ${formatUsd(cost.output)}`,
  ].join(" · ");
}
