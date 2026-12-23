import { invoke } from "@tauri-apps/api/core";

export type AppPaths = {
  home: string;
  configDir: string;
  dataDir: string;
  appDataDir: string;
  hopBin: string;
  hopDb: string;
  serviceFile: string;
};

export type AppInfo = {
  name: string;
  version: string;
  paths: AppPaths;
  hopBinExists: boolean;
  serviceFileExists: boolean;
  hopDbExists: boolean;
};

export type ProviderInfo = {
  id: string;
  name: string;
  activation: string;
  apiKeyMasked: string;
  baseUrl: string;
};

export type ServiceStatus = {
  online: boolean;
  url: string;
  providers: ProviderInfo[];
  error: string | null;
};

export type ServiceAction = "start" | "stop" | "restart";

export type ActionResult = {
  ok: boolean;
  message: string;
};

export function isTauri(): boolean {
  return typeof window !== "undefined" && "__TAURI_INTERNALS__" in window;
}

export function getAppInfo(): Promise<AppInfo> {
  return invoke<AppInfo>("app_info");
}

export type HopProvision = {
  installedBinary: boolean;
  createdServiceConfig: boolean;
  binaryReady: boolean;
  serviceFileReady: boolean;
};

export function hopEnsure(): Promise<HopProvision> {
  return invoke<HopProvision>("hop_ensure");
}

export function getServiceStatus(): Promise<ServiceStatus> {
  return invoke<ServiceStatus>("service_status");
}

export function runServiceAction(action: ServiceAction): Promise<ActionResult> {
  return invoke<ActionResult>("service_action", { action });
}

export function backupExportFile(includeChat = true): Promise<string | null> {
  return invoke<string | null>("backup_export_file", { includeChat });
}

export function backupImportFile(): Promise<string | null> {
  return invoke<string | null>("backup_import_file");
}

export function backupDaily(): Promise<string> {
  return invoke<string>("backup_daily");
}

export type ShellProcess = {
  id: string;
  command: string;
  cwd: string;
  status: string;
  pid: number | null;
  started: number;
};

export type PtyProcess = {
  id: string;
  title: string;
  command: string;
  cwd: string;
  status: string;
  pid: number;
};

export type ProcessSnapshot = { shells: ShellProcess[]; ptys: PtyProcess[] };

export function getBackgroundProcesses(): Promise<ProcessSnapshot> {
  return invoke<ProcessSnapshot>("background_processes");
}

export function settingsGet(key: string): Promise<string | null> {
  return invoke<string | null>("settings_get", { key });
}

export type UpdateCheck = {
  current: string;
  latest: string | null;
  url: string | null;
  hasUpdate: boolean;
  message: string;
};

export function checkUpdate(): Promise<UpdateCheck> {
  return invoke<UpdateCheck>("app_check_update");
}

export type GitHubTokenStatus = {
  configured: boolean;
  masked: string | null;
};

export function githubTokenStatus(): Promise<GitHubTokenStatus> {
  return invoke<GitHubTokenStatus>("github_token_status");
}

export function githubTokenSet(token: string): Promise<GitHubTokenStatus> {
  return invoke<GitHubTokenStatus>("github_token_set", { token });
}

export function githubTokenClear(): Promise<GitHubTokenStatus> {
  return invoke<GitHubTokenStatus>("github_token_clear");
}

export type UpdateInstallResult = {
  installed: boolean;
  version: string | null;
  message: string;
};

export function appUpdateInstall(): Promise<UpdateInstallResult> {
  return invoke<UpdateInstallResult>("app_update_install");
}

export function settingsSet(key: string, value: string): Promise<void> {
  return invoke<void>("settings_set", { key, value });
}

export function logsTail(source: "hop" | "farm" | "app", lines = 120): Promise<string[]> {
  return invoke<string[]>("logs_tail", { source, lines });
}

export function logsExport(fileName: string, content: string): Promise<string> {
  return invoke<string>("logs_export", { fileName, content });
}

export function revealPath(kind: string): Promise<void> {
  return invoke<void>("app_reveal_path", { kind });
}

export type FileAudit = {
  path: string;
  name: string;
  kindGuess: string;
  size: number;
  findings: string[];
  safe: boolean;
};

export function auditFile(path: string): Promise<FileAudit> {
  return invoke<FileAudit>("extensions_audit_file", { path });
}

export type CronAction = {
  execute: string | null;
  arguments: string | null;
  workingDirectory: string | null;
};

export type CronTrigger = {
  kind: string | null;
  startBoundary: string | null;
  enabled: boolean | null;
  interval: string | null;
  duration: string | null;
};

export type CronTask = {
  name: string;
  path: string;
  state: string;
  description: string | null;
  actions: CronAction[];
  triggers: CronTrigger[];
  lastRunTime: string | null;
  nextRunTime: string | null;
  lastTaskResult: number | null;
  missedRuns: number | null;
};

export function cronList(): Promise<CronTask[]> {
  return invoke<CronTask[]>("cron_list");
}

export function cronRun(name: string, path: string): Promise<string> {
  return invoke<string>("cron_run", { name, path });
}

export function cronSetEnabled(name: string, path: string, enabled: boolean): Promise<string> {
  return invoke<string>("cron_set_enabled", { name, path, enabled });
}

export function cronStop(name: string, path: string): Promise<string> {
  return invoke<string>("cron_stop", { name, path });
}

export function cronLogTail(source = "cron", lines = 150): Promise<string[]> {
  return invoke<string[]>("cron_log_tail", { source, lines });
}

export type MemoryProject = {
  name: string;
  rootPath: string;
  branch: string | null;
};

export function memoryProjects(): Promise<MemoryProject[]> {
  return invoke<MemoryProject[]>("memory_projects");
}
