import { invoke } from "@tauri-apps/api/core";

export type GretongStatus = {
  installed: boolean;
  running: boolean;
  version: string | null;
  port: number;
  apiUrl: string;
  statusText: string;
  farmingEnabled: boolean;
};

export type GretongResult = {
  ok: boolean;
  message: string;
};

export type GretongLogs = {
  updatedAt: number | null;
  text: string;
};

export type GretongAccount = {
  slot: string;
  masked: string;
  models: string[];
  active: boolean;
};

export type GretongAccounts = {
  total: number;
  active: number;
  poolBytes: number;
  poolUpdatedAt: number | null;
  accounts: GretongAccount[];
};

export function gretongStatus(): Promise<GretongStatus> {
  return invoke<GretongStatus>("gretong_status");
}

export function gretongStart(): Promise<GretongResult> {
  return invoke<GretongResult>("gretong_start");
}

export function gretongStop(): Promise<GretongResult> {
  return invoke<GretongResult>("gretong_stop");
}

export function gretongDoctor(): Promise<string> {
  return invoke<string>("gretong_doctor");
}

export function gretongModels(): Promise<string[]> {
  return invoke<string[]>("gretong_models");
}

export function gretongLogs(lines = 200): Promise<GretongLogs> {
  return invoke<GretongLogs>("gretong_logs", { lines });
}

export function gretongAccounts(): Promise<GretongAccounts> {
  return invoke<GretongAccounts>("gretong_accounts");
}
