import { afterEach, describe, expect, it, vi } from "vitest";

import type { FarmStatus } from "@/lib/invoke";

import { claimFarmAutoRestart, FARM_AUTO_RESTART_COOLDOWN_MS, isFarmStalled } from "./farm";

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
    lastActivityAgeSeconds: 40,
    paused: false,
    poolFile: "pool.txt",
    harvestFile: "harvest.txt",
    ...overrides,
  };
}

describe("isFarmStalled", () => {
  it("treats a running runner with recent ingest as healthy", () => {
    expect(isFarmStalled(status())).toBe(false);
  });

  it("treats missing ingest and activity age as stalled", () => {
    expect(
      isFarmStalled(status({ lastIngestAgeSeconds: null, lastActivityAgeSeconds: null })),
    ).toBe(true);
  });

  it("treats old ingest as stalled when worker log is also old", () => {
    expect(
      isFarmStalled(status({ lastIngestAgeSeconds: 601, lastActivityAgeSeconds: 601 })),
    ).toBe(true);
  });

  it("keeps an active worker alive even before the next account is ingested", () => {
    expect(
      isFarmStalled(status({ lastIngestAgeSeconds: 900, lastActivityAgeSeconds: 20 })),
    ).toBe(false);
  });

  it("treats stopped or frozen runner as stalled", () => {
    expect(isFarmStalled(status({ runner: null }))).toBe(true);
    expect(isFarmStalled(status({ runnerAgeSeconds: 120 }))).toBe(true);
  });

  it("is not stalled while paused", () => {
    expect(isFarmStalled(status({ paused: true, runner: null }))).toBe(false);
  });
});

describe("claimFarmAutoRestart", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("allows once then blocks within cooldown", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    });
    expect(claimFarmAutoRestart(1_000)).toBe(true);
    expect(claimFarmAutoRestart(1_000 + FARM_AUTO_RESTART_COOLDOWN_MS - 1)).toBe(false);
    expect(claimFarmAutoRestart(1_000 + FARM_AUTO_RESTART_COOLDOWN_MS)).toBe(true);
  });
});
