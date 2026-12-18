import type { Todo } from "../../lib/invoke";

export type ColumnDef = { id: string; label: string; statuses: string[]; accent: string };

export const COLUMNS: ColumnDef[] = [
  { id: "queue", label: "Antrean", statuses: ["pending"], accent: "text-muted" },
  { id: "running", label: "Berjalan", statuses: ["running"], accent: "text-accent" },
  { id: "done", label: "Selesai", statuses: ["done"], accent: "text-accent" },
  {
    id: "failed",
    label: "Gagal",
    statuses: ["failed", "blocked", "cancelled"],
    accent: "text-danger",
  },
];

export function itemsForColumn(todos: Todo[], column: ColumnDef): Todo[] {
  return todos.filter((todo) => column.statuses.includes(todo.status));
}

export function movePendingIds(todos: Todo[], todoId: string, delta: number): string[] | null {
  const index = todos.findIndex((todo) => todo.id === todoId);
  if (index < 0) return null;
  const target = index + delta;
  if (target < 0 || target >= todos.length) return null;
  if (todos[index].status !== "pending" || todos[target].status !== "pending") return null;
  const ids = todos.map((todo) => todo.id);
  [ids[index], ids[target]] = [ids[target], ids[index]];
  return ids;
}
