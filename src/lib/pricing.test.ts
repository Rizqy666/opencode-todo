import { describe, expect, it } from "vitest";
import { estimateCost, formatUsd, isOffPeak, normalizeModelName } from "./pricing";

const offPeak = new Date("2026-12-22T01:00:00+08:00");
const peak = new Date("2026-12-22T12:00:00+08:00");

describe("pricing", () => {
  it("normalizes provider prefixes and free suffix", () => {
    expect(normalizeModelName("tokenharbor/deepseek-v4.1-flash:free")).toBe("deepseek-v4.1-flash");
    expect(normalizeModelName("gretong/@grt/deepseek-v4.1-flash")).toBe("deepseek-v4.1-flash");
  });

  it("detects off-peak window in UTC+8", () => {
    expect(isOffPeak(offPeak)).toBe(true);
    expect(isOffPeak(peak)).toBe(false);
  });

  it("computes deepseek-v4.1-flash cost per token buckets", () => {
    const tokens = { input: 1_000_000, output: 1_000_000, cacheRead: 1_000_000 };
    const off = estimateCost("tokenharbor/deepseek-v4.1-flash:free", tokens, offPeak);
    expect(off.total).toBeCloseTo(0.003 + 0.15 + 0.6);
    const on = estimateCost("tokenharbor/deepseek-v4.1-flash:free", tokens, peak);
    expect(on.total).toBeCloseTo(0.006 + 0.3 + 1.2);
  });

  it("marks unknown models and formats small cost", () => {
    expect(estimateCost("gretong/@grt/gemma-4-26b-a4b-it", { input: 1, output: 1, cacheRead: 0 }, peak).known).toBe(false);
    expect(formatUsd(0.0000123)).toBe("$0.000012");
    expect(formatUsd(0.12345)).toBe("$0.1235");
  });
});
