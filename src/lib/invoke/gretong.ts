import { invoke } from "@tauri-apps/api/core";

export type GretongStatus = {
  installed: boolean;
  running: boolean;
  version: string | null;
  port: number;
  apiUrl: string;
  statusText: string;
  farmingEnabled: boolean;
  routes: number;
  models: string[];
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

export function gretongAccounts(): Promise<GretongAccounts> {
  return invoke<GretongAccounts>("gretong_accounts");
}

export function gretongDoctor(): Promise<string> {
  return invoke<string>("gretong_doctor");
}
