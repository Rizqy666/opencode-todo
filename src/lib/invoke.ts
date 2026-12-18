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
  agent: string | null;
  model: string | null;
  createdAt: number;
  updatedAt: number;
};

export type ChatAgent = {
  id: string;
  name: string;
  description: string | null;
  mode: string | null;
  hidden: boolean;
};

export type ChatMessage = {
  id: string;
  role: "user" | "assistant" | string;
  text: string;
  createdAt: number;
};

export function chatListSessions(search?: string): Promise<ChatSession[]> {
  return invoke<ChatSession[]>("chat_list_sessions", { search: search?.trim() || null });
}

export function chatMessages(sessionId: string): Promise<ChatMessage[]> {
  return invoke<ChatMessage[]>("chat_messages", { sessionId });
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

export function chatSend(sessionId: string, text: string): Promise<void> {
  return invoke<void>("chat_send", { sessionId, text });
}

export function chatInterrupt(sessionId: string): Promise<void> {
  return invoke<void>("chat_interrupt", { sessionId });
}
