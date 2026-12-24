import type { FarmStatus } from "@/lib/invoke";

export const FARM_STALL_SECONDS = 600;
const RUNNER_STALE_SECONDS = 60;
const AUTO_RESTART_KEY = "opencode-todo.farm.lastAutoRestart";
export const FARM_AUTO_RESTART_COOLDOWN_MS = 5 * 60 * 1000;

export function claimFarmAutoRestart(now = Date.now()): boolean {
  try {
    const last = Number(localStorage.getItem(AUTO_RESTART_KEY) ?? "0");
    if (last > 0 && now - last < FARM_AUTO_RESTART_COOLDOWN_MS) return false;
    localStorage.setItem(AUTO_RESTART_KEY, String(now));
    return true;
  } catch {
    return true;
  }
}

export function isFarmStalled(status: FarmStatus): boolean {
  if (status.paused) return false;
  if (!status.runner?.running) return true;
  if (status.runnerAgeSeconds === null || status.runnerAgeSeconds > RUNNER_STALE_SECONDS)
    return true;
  const activity = status.lastActivityAgeSeconds ?? status.lastIngestAgeSeconds;
  if (activity === null) return true;
  return activity > FARM_STALL_SECONDS;
}
