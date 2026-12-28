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

export type ProxyPool = { name: string; count: number; active: boolean };
export type ProxyEntry = { index: number; masked: string };
export type ProxyState = { activePool: string; pools: ProxyPool[]; proxies: ProxyEntry[] };

export function gretongStatus(): Promise<GretongStatus> {
  return invoke<GretongStatus>("gretong_status");
}

export function gretongAccounts(): Promise<GretongAccounts> {
  return invoke<GretongAccounts>("gretong_accounts");
}

export function gretongDoctor(): Promise<string> {
  return invoke<string>("gretong_doctor");
}

export function gretongProxyState(): Promise<ProxyState> {
  return invoke<ProxyState>("gretong_proxy_state");
}

export function gretongProxyAdd(pool: string | null, proxy: string): Promise<ProxyState> {
  return invoke<ProxyState>("gretong_proxy_add", { pool, proxy });
}

export function gretongProxyAddBulk(pool: string | null, text: string): Promise<ProxyState> {
  return invoke<ProxyState>("gretong_proxy_add_bulk", { pool, text });
}

export function gretongProxyRemove(index: number): Promise<ProxyState> {
  return invoke<ProxyState>("gretong_proxy_remove", { index });
}

export function gretongProxyUse(pool: string): Promise<ProxyState> {
  return invoke<ProxyState>("gretong_proxy_use", { pool });
}
