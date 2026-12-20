import { invoke } from "@tauri-apps/api/core";

export type PoolKey = { provider: string; masked: string; active: boolean };

export type RotationInfo = {
  ok: boolean;
  fromLabel: string | null;
  toLabel: string | null;
  at: number | null;
};

export type PoolStatus = {
  total: number;
  thk: number;
  other: number;
  keys: PoolKey[];
  guardBad: string[];
  activeLabel: string | null;
  credentialCount: number;
  rotation: RotationInfo | null;
  poolFile: string;
  guardFile: string;
};

export function getPoolStatus(): Promise<PoolStatus> {
  return invoke<PoolStatus>("pool_status");
}

export function poolForceRotate(): Promise<string> {
  return invoke<string>("pool_force_rotate");
}

export type AutoRotateStatus = {
  task: string;
  exists: boolean;
  enabled: boolean;
};

export function poolAutoRotate(): Promise<AutoRotateStatus> {
  return invoke<AutoRotateStatus>("pool_auto_rotate");
}

export function poolSetAutoRotate(enabled: boolean): Promise<AutoRotateStatus> {
  return invoke<AutoRotateStatus>("pool_set_auto_rotate", { enabled });
}
