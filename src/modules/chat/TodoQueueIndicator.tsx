import { ListTodoIcon, PauseIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { navigateModule } from "@/lib/nav";
import { useTodoQueueState } from "./useTodoQueueState";

export function TodoQueueIndicator() {
  const todo = useTodoQueueState();
  if (!todo.running && todo.pendingCount === 0) return null;

  const label = todo.running
    ? `Tugas: ${todo.currentTitle || "berjalan"}`
    : todo.paused
      ? `${todo.pendingCount} tugas (jeda)`
      : `${todo.pendingCount} tugas menunggu`;

  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={() => navigateModule("todo")}
      className="h-7 max-w-[min(16rem,65vw)] gap-1.5 rounded-full border-primary/30 bg-primary/10 px-2.5 text-[11px] text-primary hover:bg-primary/20"
      title="Buka kanban tugas"
    >
      {todo.running ? (
        <Spinner className="size-3 shrink-0" />
      ) : todo.paused ? (
        <PauseIcon className="size-3 shrink-0" />
      ) : (
        <ListTodoIcon className="size-3.5 shrink-0" />
      )}
      <span className="truncate">{label}</span>
    </Button>
  );
}
