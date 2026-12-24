import { invoke } from "@tauri-apps/api/core";

export type FarmRunnerInfo = {
  pid: number | null;
  running: boolean;
  added: number;
  poolThk: number;
  attempts: number | null;
  updatedAt: string | null;
};

export type FarmStatus = {
  poolTotal: number;
  poolThk: number;
  poolOther: number;
  harvestTotal: number;
  guardBad: number;
  runner: FarmRunnerInfo | null;
  runnerAgeSeconds: number | null;
  lastIngestAgeSeconds: number | null;
  lastActivityAgeSeconds: number | null;
  paused: boolean;
  poolFile: string;
  harvestFile: string;
};

export function getFarmStatus(): Promise<FarmStatus> {
  return invoke<FarmStatus>("farm_status");
}

export type FarmLog = string[];

export function farmLogTail(lines = 80): Promise<string[]> {
  return invoke<string[]>("farm_log_tail", { lines });
}

export type FarmRestartResult = { ok: boolean; message: string };

export function farmRestartRunner(): Promise<FarmRestartResult> {
  return invoke<FarmRestartResult>("farm_restart_runner");
}

export function farmSetPaused(paused: boolean): Promise<FarmRestartResult> {
  return invoke<FarmRestartResult>("farm_set_paused", { paused });
}
