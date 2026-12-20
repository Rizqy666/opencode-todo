import { invoke } from "@tauri-apps/api/core";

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

export function chatDetach(sessionId: string, detached: boolean): Promise<void> {
  return invoke<void>("chat_detach", { sessionId, detached });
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

export function chatSynthetic(
  sessionId: string,
  text: string,
  description?: string,
): Promise<void> {
  return invoke<void>("chat_synthetic", { sessionId, text, description });
}
