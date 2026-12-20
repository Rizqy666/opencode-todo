import { describe, expect, it } from "vitest";

import { contextPercent, normalizeThreshold, shouldAutoCompact } from "./autoCompact";

const base = {
  sessionId: "ses_abc",
  running: false,
  percent: 75,
  threshold: 70,
  last: null,
};

describe("contextPercent", () => {
  it("returns 0 when usage is missing or limit is not positive", () => {
    expect(contextPercent(null)).toBe(0);
    expect(contextPercent({ estimatedTotal: 10, limit: 0 })).toBe(0);
  });

  it("rounds the usage percentage", () => {
    expect(contextPercent({ estimatedTotal: 700, limit: 1000 })).toBe(70);
    expect(contextPercent({ estimatedTotal: 706, limit: 1000 })).toBe(71);
  });
});

describe("normalizeThreshold", () => {
  it("clamps thresholds into the allowed range", () => {
    expect(normalizeThreshold(-5)).toBe(0);
    expect(normalizeThreshold(120)).toBe(95);
    expect(normalizeThreshold(69.6)).toBe(70);
    expect(normalizeThreshold(Number.NaN)).toBe(0);
  });
});

describe("shouldAutoCompact", () => {
  it("skips when disabled, running, or without a session", () => {
    expect(shouldAutoCompact({ ...base, threshold: 0 })).toBe(false);
    expect(shouldAutoCompact({ ...base, running: true })).toBe(false);
    expect(shouldAutoCompact({ ...base, sessionId: null })).toBe(false);
  });

  it("skips below the threshold and triggers at or above it", () => {
    expect(shouldAutoCompact({ ...base, percent: 69 })).toBe(false);
    expect(shouldAutoCompact({ ...base, percent: 70 })).toBe(true);
  });

  it("does not repeat for the same session until usage grows by the step", () => {
    const last = { sessionId: "ses_abc", percent: 72 };
    expect(shouldAutoCompact({ ...base, percent: 75, last })).toBe(false);
    expect(shouldAutoCompact({ ...base, percent: 81, last })).toBe(false);
    expect(shouldAutoCompact({ ...base, percent: 82, last })).toBe(true);
  });

  it("allows another session even when its percent is close to the last mark", () => {
    const last = { sessionId: "ses_other", percent: 72 };
    expect(shouldAutoCompact({ ...base, percent: 75, last })).toBe(true);
  });
});
