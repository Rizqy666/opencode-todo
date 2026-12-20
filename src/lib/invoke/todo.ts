import { invoke } from "@tauri-apps/api/core";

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
