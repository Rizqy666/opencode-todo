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

export function getServiceStatus(): Promise<ServiceStatus> {
  return invoke<ServiceStatus>("service_status");
}

export function runServiceAction(action: ServiceAction): Promise<ActionResult> {
  return invoke<ActionResult>("service_action", { action });
}

export type TodoStatus = "pending" | "running" | "done" | "failed" | "blocked" | "cancelled";

export type Todo = {
  id: string;
  title: string;
  prompt: string;
  projectDir: string;
  model: string | null;
  agent: string | null;
  status: TodoStatus;
  sortOrder: number;
  priority: number;
  sessionId: string | null;
  outputSummary: string | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
};

export type NewTodo = {
  title: string;
  prompt: string;
  projectDir: string;
  model: string | null;
  agent: string | null;
  priority?: number | null;
};

export type QueueSnapshot = {
  running: boolean;
  paused: boolean;
  current: string | null;
};

export function todoList(): Promise<Todo[]> {
  return invoke<Todo[]>("todo_list");
}

export function todoAdd(input: NewTodo): Promise<Todo> {
  return invoke<Todo>("todo_add", { input });
}

export function todoDelete(id: string): Promise<void> {
  return invoke<void>("todo_delete", { id });
}

export function todoReorder(ids: string[]): Promise<void> {
  return invoke<void>("todo_reorder", { ids });
}

export function todoRetry(id: string): Promise<void> {
  return invoke<void>("todo_retry", { id });
}

export function todoQueueStart(): Promise<QueueSnapshot> {
  return invoke<QueueSnapshot>("todo_queue_start");
}

export function todoQueuePause(): Promise<QueueSnapshot> {
  return invoke<QueueSnapshot>("todo_queue_pause");
}

export function todoQueueStatus(): Promise<QueueSnapshot> {
  return invoke<QueueSnapshot>("todo_queue_status");
}

export type ChatSession = {
  id: string;
  title: string;
  directory: string | null;
  agent: string | null;
  model: string | null;
  createdAt: number;
  updatedAt: number;
  pinned: boolean;
  cost: number;
  tokensInput: number;
  tokensOutput: number;
  tokensCacheRead: number;
  detached: boolean;
};

export type ChatAgent = {
  id: string;
  name: string;
  description: string | null;
  mode: string | null;
  hidden: boolean;
};

export type MessagePart = {
  kind: "text" | "reasoning" | "tool" | string;
  text: string | null;
  name: string | null;
  status: string | null;
  input: string | null;
  output: string | null;
  durationMs: number | null;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | string;
  createdAt: number;
  agent: string | null;
  modelId: string | null;
  modelProvider: string | null;
  durationMs: number | null;
  tokensOutput: number;
  cost: number;
  parts: MessagePart[];
};

export type ContextUsage = {
  estimatedTotal: number;
  measured: number;
  limit: number;
  model: string | null;
};

export function chatListSessions(search?: string): Promise<ChatSession[]> {
  return invoke<ChatSession[]>("chat_list_sessions", { search: search?.trim() || null });
}

export type MessagePage = {
  messages: ChatMessage[];
  previousCursor: string | null;
  nextCursor: string | null;
};

export function chatMessages(sessionId: string): Promise<MessagePage> {
  return invoke<MessagePage>("chat_messages", { sessionId });
}

export function chatMessagesPage(sessionId: string, cursor: string): Promise<MessagePage> {
  return invoke<MessagePage>("chat_messages_page", { sessionId, cursor });
}

export function chatAgents(): Promise<ChatAgent[]> {
  return invoke<ChatAgent[]>("chat_agents");
}

export function chatCreateSession(
  title: string | null,
  directory: string | null,
  agent: string | null,
): Promise<ChatSession> {
  return invoke<ChatSession>("chat_create_session", { title, directory, agent });
}

export function chatSetAgent(sessionId: string, agent: string): Promise<void> {
  return invoke<void>("chat_set_agent", { sessionId, agent });
}

export type ChatFileInput = { uri: string; name?: string };

export function chatSend(
  sessionId: string,
  text: string,
  files: ChatFileInput[] = [],
  delivery?: "steer" | "queue",
  skills: string[] = [],
): Promise<void> {
  return invoke<void>("chat_send", { sessionId, text, files, delivery, skills });
}

export type PermissionRequest = {
  id: string;
  action: string;
  resources: string[];
  message: string | null;
};

export function chatPermissions(sessionId: string): Promise<PermissionRequest[]> {
  return invoke<PermissionRequest[]>("chat_permissions", { sessionId });
}

export function chatPermissionReply(
  sessionId: string,
  requestId: string,
  decision: "once" | "always" | "reject",
  message?: string,
): Promise<void> {
  return invoke<void>("chat_permission_reply", { sessionId, requestId, decision, message });
}

export type ModelOption = {
  id: string;
  name: string;
  providerId: string;
  modelId: string;
  contextLimit: number;
  enabled: boolean;
  variants: string[];
};

export function chatModels(): Promise<ModelOption[]> {
  return invoke<ModelOption[]>("chat_models");
}

export function chatSetModel(
  sessionId: string,
  providerId: string,
  modelId: string,
  variant?: string,
): Promise<void> {
  return invoke<void>("chat_set_model", { sessionId, providerId, modelId, variant });
}

export function chatFork(sessionId: string): Promise<ChatSession> {
  return invoke<ChatSession>("chat_fork", { sessionId });
}

export function chatRevert(sessionId: string, messageId: string, files = false): Promise<void> {
  return invoke<void>("chat_revert", { sessionId, messageId, files });
}

export type FormOption = { value: string; label: string };

export type FormField = {
  key: string;
  title: string | null;
  description: string | null;
  fieldType: string;
  required: boolean;
  options: FormOption[];
  default: unknown;
};

export type FormInfo = {
  id: string;
  title: string;
  fields: FormField[];
};

export function chatForms(sessionId: string): Promise<FormInfo[]> {
  return invoke<FormInfo[]>("chat_forms", { sessionId });
}

export function chatFormReply(
  sessionId: string,
  formId: string,
  answer: Record<string, unknown>,
): Promise<void> {
  return invoke<void>("chat_form_reply", { sessionId, formId, answer });
}

export function chatExportJson(sessionId: string): Promise<string> {
  return invoke<string>("chat_export_json", { sessionId });
}

export function chatImportJson(jsonText: string): Promise<ChatSession> {
  return invoke<ChatSession>("chat_import_json", { jsonText });
}

export type InboxItem = {
  id: string;
  text: string;
  delivery: string;
  createdAt: number;
};

export function chatInbox(sessionId: string): Promise<InboxItem[]> {
  return invoke<InboxItem[]>("chat_inbox", { sessionId });
}

export function chatCancelInbox(sessionId: string, inboxId: string): Promise<void> {
  return invoke<void>("chat_cancel_inbox", { sessionId, inboxId });
}

export function chatBranch(directory: string): Promise<string> {
  return invoke<string>("chat_branch", { directory });
}

export type WorkshopAdvanced = {
  mcp: string[];
  skills: string[];
  plugins: string[];
  bundles: string[];
  memoryProjects: string[];
};

export type Workshop = {
  id: string;
  name: string;
  path: string;
  advanced: WorkshopAdvanced | null;
};

export function workshopList(): Promise<Workshop[]> {
  return invoke<Workshop[]>("workshop_list");
}

export function workshopAdd(
  name: string,
  path: string,
  advanced?: WorkshopAdvanced | null,
): Promise<Workshop> {
  return invoke<Workshop>("workshop_add", { name, path, advanced: advanced ?? null });
}

export function workshopApplyConfig(id: string): Promise<string> {
  return invoke<string>("workshop_apply_config", { id });
}

export function workshopUpdate(
  id: string,
  name: string,
  path: string,
  advanced?: WorkshopAdvanced | null,
): Promise<Workshop> {
  return invoke<Workshop>("workshop_update", { id, name, path, advanced: advanced ?? null });
}

export function chatDetach(sessionId: string, detached: boolean): Promise<void> {
  return invoke<void>("chat_detach", { sessionId, detached });
}

export function workshopRemove(id: string): Promise<void> {
  return invoke<void>("workshop_remove", { id });
}

export function chatInterrupt(sessionId: string): Promise<void> {
  return invoke<void>("chat_interrupt", { sessionId });
}

export function chatRename(sessionId: string, title: string): Promise<void> {
  return invoke<void>("chat_rename", { sessionId, title });
}

export function chatDelete(sessionId: string): Promise<void> {
  return invoke<void>("chat_delete", { sessionId });
}

export function chatTrashList(): Promise<ChatSession[]> {
  return invoke<ChatSession[]>("chat_trash_list");
}

export function chatTrashRestore(sessionId: string): Promise<void> {
  return invoke<void>("chat_trash_restore", { sessionId });
}

export function chatTrashPurge(sessionId: string): Promise<void> {
  return invoke<void>("chat_trash_purge", { sessionId });
}

export function chatCompact(sessionId: string, delivery?: "steer" | "queue"): Promise<void> {
  return invoke<void>("chat_compact", { sessionId, delivery });
}

export function chatPin(sessionId: string, pinned: boolean): Promise<void> {
  return invoke<void>("chat_pin", { sessionId, pinned });
}

export function chatContextUsage(sessionId: string): Promise<ContextUsage> {
  return invoke<ContextUsage>("chat_context_usage", { sessionId });
}

export function chatActive(): Promise<string[]> {
  return invoke<string[]>("chat_active");
}

export function chatDiff(sessionId: string, directory?: string | null): Promise<unknown> {
  return invoke<unknown>("chat_diff", { sessionId, directory: directory || null });
}

export function chatSetInboxDelivery(
  sessionId: string,
  inboxId: string,
  delivery: "steer" | "queue",
): Promise<void> {
  return invoke<void>("chat_set_inbox_delivery", { sessionId, inboxId, delivery });
}

export function chatReorderInbox(sessionId: string, ids: string[]): Promise<void> {
  return invoke<void>("chat_reorder_inbox", { sessionId, ids });
}

export function chatMoveSession(sessionId: string, directory: string): Promise<void> {
  return invoke<void>("chat_move_session", { sessionId, directory });
}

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
  poolFile: string;
  harvestFile: string;
};

export function getFarmStatus(): Promise<FarmStatus> {
  return invoke<FarmStatus>("farm_status");
}

export type SkillInfo = {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
};

export type McpInfo = {
  name: string;
  title: string | null;
  status: string;
  connected: boolean;
};

export type PluginInfo = {
  id: string;
  source: string;
  features: string[];
  status: string;
};

export type PluginConfigEntry = {
  package: string;
  enabled: boolean;
};

export type SkillAudit = {
  provider: string;
  status: string;
};

export type ExtensionsStatus = {
  skills: SkillInfo[];
  mcp: McpInfo[];
  plugins: PluginInfo[];
  pluginConfig: PluginConfigEntry[];
  disabledDir: string;
};

export type AddMcpInput = {
  name: string;
  url?: string;
  command?: string[];
  env?: string[];
  headers?: string[];
};

export function addMcp(input: AddMcpInput): Promise<string> {
  return invoke<string>("extensions_add_mcp", { ...input });
}

export function togglePlugin(pkg: string, enabled: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_plugin", { package: pkg, enabled });
}

export function skillAudit(source: string, skillId: string): Promise<SkillAudit[]> {
  return invoke<SkillAudit[]>("extensions_skill_audit", { source, skillId });
}

export function getExtensionsStatus(): Promise<ExtensionsStatus> {
  return invoke<ExtensionsStatus>("extensions_status");
}

export function toggleSkill(id: string, enabled: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_skill", { id, enabled });
}

export function toggleMcp(name: string, connect: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_mcp", { name, connect });
}

export type ChatCommand = {
  name: string;
  description: string | null;
};

export function chatCommands(): Promise<ChatCommand[]> {
  return invoke<ChatCommand[]>("chat_commands");
}

export function chatCommand(
  sessionId: string,
  name: string,
  text: string,
  files: ChatFileInput[] = [],
  delivery?: "steer" | "queue",
  skills: string[] = [],
): Promise<void> {
  return invoke<void>("chat_command", { sessionId, name, text, files, delivery, skills });
}

export type SkillsShResult = {
  id: string;
  name: string;
  source: string;
  skillId: string;
  installs: number;
};

export type InstallResult = {
  path: string;
  files: number;
};

export function searchSkillsSh(query: string, limit = 20): Promise<SkillsShResult[]> {
  return invoke<SkillsShResult[]>("extensions_search_skills", { query, limit });
}

export function installSkillSh(source: string, skillId: string): Promise<InstallResult> {
  return invoke<InstallResult>("extensions_install_skill", { source, skillId });
}

export type BundleSkill = {
  skillId: string;
  source: string;
};

export type BundleMcp = {
  name: string;
  command?: string[] | null;
};

export type SkillBundle = {
  id: string;
  name: string;
  description: string;
  builtin: boolean;
  skills: BundleSkill[];
  mcp: BundleMcp[];
  plugins: string[];
};

export type BundleApplyResult = {
  skills: string[];
  mcp: string[];
  plugins: string[];
  messages: string[];
  installed: boolean;
};

export function extensionsBundles(): Promise<SkillBundle[]> {
  return invoke<SkillBundle[]>("extensions_bundles");
}

export function extensionsSaveBundle(bundle: SkillBundle): Promise<SkillBundle[]> {
  return invoke<SkillBundle[]>("extensions_save_bundle", { bundle });
}

export function extensionsDeleteBundle(id: string): Promise<SkillBundle[]> {
  return invoke<SkillBundle[]>("extensions_delete_bundle", { id });
}

export function extensionsApplyBundle(id: string): Promise<BundleApplyResult> {
  return invoke<BundleApplyResult>("extensions_apply_bundle", { id });
}

export function backupExport(includeChat = true): Promise<string> {
  return invoke<string>("backup_export", { includeChat });
}

export function backupImport(jsonText: string): Promise<string> {
  return invoke<string>("backup_import", { jsonText });
}

export function backupDaily(): Promise<string> {
  return invoke<string>("backup_daily");
}

export type FarmLog = string[];

export function farmLogTail(lines = 80): Promise<string[]> {
  return invoke<string[]>("farm_log_tail", { lines });
}

export type FarmRestartResult = { ok: boolean; message: string };

export function farmRestartRunner(): Promise<FarmRestartResult> {
  return invoke<FarmRestartResult>("farm_restart_runner");
}

export type PoolKey = { provider: string; masked: string; active: boolean };
export type PoolStatus = {
  total: number;
  thk: number;
  other: number;
  keys: PoolKey[];
  guardBad: string[];
  activeLabel: string | null;
  credentialCount: number;
  poolFile: string;
  guardFile: string;
};

export function getPoolStatus(): Promise<PoolStatus> {
  return invoke<PoolStatus>("pool_status");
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

export function trendingSkillsSh(): Promise<SkillsShResult[]> {
  return invoke<SkillsShResult[]>("extensions_trending_skills");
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

export function importSkillFile(path: string): Promise<string> {
  return invoke<string>("extensions_import_skill", { path });
}

export function importConfigFile(path: string, kind: "mcp" | "plugins"): Promise<string[]> {
  return invoke<string[]>("extensions_import_config", { path, kind });
}

export function chatSynthetic(
  sessionId: string,
  text: string,
  description?: string,
): Promise<void> {
  return invoke<void>("chat_synthetic", { sessionId, text, description });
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
