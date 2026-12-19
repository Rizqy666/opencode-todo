import type { FarmStatus } from "@/lib/invoke";

export const FARM_STALL_SECONDS = 600;
const RUNNER_STALE_SECONDS = 60;

export function isFarmStalled(status: FarmStatus): boolean {
  if (!status.runner?.running) return true;
  if (status.runnerAgeSeconds === null || status.runnerAgeSeconds > RUNNER_STALE_SECONDS) return true;
  if (status.lastIngestAgeSeconds === null) return true;
  return status.lastIngestAgeSeconds > FARM_STALL_SECONDS;
}
