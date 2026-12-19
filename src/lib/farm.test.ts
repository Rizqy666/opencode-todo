import { describe, expect, it } from "vitest";

import type { FarmStatus } from "@/lib/invoke";

import { isFarmStalled } from "./farm";

function status(overrides: Partial<FarmStatus> = {}): FarmStatus {
  return {
    poolTotal: 10,
    poolThk: 8,
    poolOther: 2,
    harvestTotal: 8,
    guardBad: 0,
    runner: {
      pid: 100,
      running: true,
      added: 0,
      poolThk: 8,
      attempts: 1,
      updatedAt: new Date().toISOString(),
    },
    runnerAgeSeconds: 3,
    lastIngestAgeSeconds: 40,
    poolFile: "pool.txt",
    harvestFile: "harvest.txt",
    ...overrides,
  };
}

describe("isFarmStalled", () => {
  it("treats a running runner with recent ingest as healthy", () => {
    expect(isFarmStalled(status())).toBe(false);
  });

  it("treats missing ingest age as stalled", () => {
    expect(isFarmStalled(status({ lastIngestAgeSeconds: null }))).toBe(true);
  });

  it("treats old ingest as stalled", () => {
    expect(isFarmStalled(status({ lastIngestAgeSeconds: 601 }))).toBe(true);
  });

  it("treats stopped or frozen runner as stalled", () => {
    expect(isFarmStalled(status({ runner: null }))).toBe(true);
    expect(isFarmStalled(status({ runnerAgeSeconds: 120 }))).toBe(true);
  });
});
