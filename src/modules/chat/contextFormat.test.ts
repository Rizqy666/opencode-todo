import { describe, expect, it } from "vitest";

import { formatContextUsage, formatTokenCount } from "./contextFormat";

describe("formatTokenCount", () => {
  it("formats small, thousand, and million counts", () => {
    expect(formatTokenCount(0)).toBe("0");
    expect(formatTokenCount(850)).toBe("850");
    expect(formatTokenCount(1000)).toBe("1K");
    expect(formatTokenCount(292_700)).toBe("292.7K");
    expect(formatTokenCount(1_000_000)).toBe("1M");
    expect(formatTokenCount(1_250_000)).toBe("1.3M");
  });
});

describe("formatContextUsage", () => {
  it("returns empty text without usage or limit", () => {
    expect(formatContextUsage(null)).toBe("");
    expect(formatContextUsage({ estimatedTotal: 10, limit: 0 })).toBe("");
  });

  it("shows used/limit plus percent", () => {
    expect(formatContextUsage({ estimatedTotal: 292_700, limit: 1_000_000 })).toBe(
      "292.7K/1M 29%",
    );
  });
});
