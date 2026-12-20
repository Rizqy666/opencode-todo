import { invoke } from "@tauri-apps/api/core";

export type FileEntry = {
  name: string;
  path: string;
  isDir: boolean;
  size: number;
};

export type FileListing = {
  path: string;
  entries: FileEntry[];
  truncated: boolean;
};

export type FileContent = {
  path: string;
  content: string;
  size: number;
  truncated: boolean;
};

export function filesList(directory: string, path = ""): Promise<FileListing> {
  return invoke<FileListing>("files_list", { directory, path: path || null });
}

export function filesRead(directory: string, path: string): Promise<FileContent> {
  return invoke<FileContent>("files_read", { directory, path });
}

export function filesWrite(directory: string, path: string, content: string): Promise<string> {
  return invoke<string>("files_write", { directory, path, content });
}

export type ExecResult = {
  ok: boolean;
  exitCode: number | null;
  output: string;
  timedOut: boolean;
};

export function workspaceExec(
  directory: string,
  command: string,
  timeoutSecs?: number,
): Promise<ExecResult> {
  return invoke<ExecResult>("workspace_exec", {
    directory,
    command,
    timeoutSecs: timeoutSecs ?? null,
  });
}

export type MemoryDoc = {
  name: string;
  path: string;
  exists: boolean;
  content: string;
  size: number;
};

export function memoryDocs(directory: string): Promise<MemoryDoc[]> {
  return invoke<MemoryDoc[]>("memory_docs", { directory });
}

export function memorySave(directory: string, name: string, content: string): Promise<string> {
  return invoke<string>("memory_save", { directory, name, content });
}

export function memoryAppend(directory: string, name: string, entry: string): Promise<string> {
  return invoke<string>("memory_append", { directory, name, entry });
}

export function captureScreen(): Promise<string> {
  return invoke<string>("capture_screen");
}

export function captureVoice(): Promise<string> {
  return invoke<string>("capture_voice");
}

export function ocrImage(dataUri: string): Promise<string> {
  return invoke<string>("ocr_image", { dataUri });
}

export type SearchHit = {
  sessionId: string;
  sessionTitle: string;
  messageId: string;
  role: string;
  snippet: string;
  createdAt: number;
};

export type ModelStat = {
  model: string;
  sessions: number;
  cost: number;
  tokensInput: number;
  tokensOutput: number;
  tokensCacheRead: number;
  lastUsed: number;
};

export function chatSearchMessages(query: string, limit?: number): Promise<SearchHit[]> {
  return invoke<SearchHit[]>("chat_search_messages", { query, limit: limit ?? null });
}

export function chatModelStats(): Promise<ModelStat[]> {
  return invoke<ModelStat[]>("chat_model_stats");
}

export function chatDailyCost(): Promise<number> {
  return invoke<number>("chat_daily_cost");
}

export type PromptItem = {
  id: string;
  title: string;
  body: string;
  createdAt: string;
};

export function promptsList(): Promise<PromptItem[]> {
  return invoke<PromptItem[]>("prompts_list");
}

export function promptsAdd(title: string, body: string): Promise<PromptItem> {
  return invoke<PromptItem>("prompts_add", { title, body });
}

export function promptsDelete(id: string): Promise<void> {
  return invoke<void>("prompts_delete", { id });
}

export type Hook = {
  id: string;
  name: string;
  command: string;
  trigger: string;
};

export function hooksList(workspaceId: string): Promise<Hook[]> {
  return invoke<Hook[]>("hooks_list", { workspaceId });
}

export function hooksSave(workspaceId: string, hooks: Hook[]): Promise<Hook[]> {
  return invoke<Hook[]>("hooks_save", { workspaceId, hooks });
}
