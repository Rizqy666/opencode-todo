import { useCallback, useEffect, useRef, useState } from "react";
import { FolderIcon, PlusIcon, PlayIcon, PauseIcon, ZapIcon, ZapOffIcon } from "lucide-react";
import { listen } from "@tauri-apps/api/event";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  isTauri,
  todoAdd,
  todoDelete,
  todoList,
  todoQueuePause,
  todoQueueStart,
  todoQueueStatus,
  todoReorder,
  todoRetry,
  type NewTodo,
  type QueueSnapshot,
  type Todo,
} from "@/lib/invoke";
import { notify } from "@/lib/notify";
import { useAppSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { COLUMNS, itemsForColumn, movePendingIds } from "./board";
import { TodoCard } from "./TodoCard";
import { TodoForm } from "./TodoForm";

const EMPTY_QUEUE: QueueSnapshot = { running: false, paused: false, current: null };
const MAX_PROGRESS_LINES = 150;

export default function TodoView() {
  const [todos, setTodos] = useState<Todo[]>([]);
  const [queue, setQueue] = useState<QueueSnapshot>(EMPTY_QUEUE);
  const [progress, setProgress] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRun, setAutoRun] = useState(
    () => localStorage.getItem("opencode-todo.todo.autoRun") === "1",
  );
  const previousStatus = useRef(new Map<string, string>());
  const settings = useAppSettings();
  const resumedRef = useRef(false);
  const QUEUE_ACTIVE_KEY = "opencode-todo.todo.queueActive";

  const load = useCallback(async () => {
    if (!isTauri()) {
      setLoading(false);
      return;
    }
    try {
      const [list, snap] = await Promise.all([todoList(), todoQueueStatus()]);
      const prev = previousStatus.current;
      for (const todo of list) {
        const before = prev.get(todo.id);
        if (before === "running" && ["done", "failed", "blocked"].includes(todo.status)) {
          void notify(`Todo ${todo.status}`, todo.title);
        }
        prev.set(todo.id, todo.status);
      }
      setTodos(list);
      setQueue(snap);
      setError(null);
      const hasPending = list.some((todo) => todo.status === "pending");
      if (snap.running) localStorage.setItem(QUEUE_ACTIVE_KEY, "1");
      else if (!hasPending) localStorage.removeItem(QUEUE_ACTIVE_KEY);
      if (!resumedRef.current) {
        resumedRef.current = true;
        if (
          settings.resumeQueue &&
          !snap.running &&
          hasPending &&
          localStorage.getItem(QUEUE_ACTIVE_KEY) === "1"
        ) {
          await todoQueueStart();
        }
      }
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [settings.resumeQueue]);

  useEffect(() => {
    if (!isTauri()) return;
    const initial = window.setTimeout(() => void load(), 0);
    const unlistenChanged = listen("todo:changed", () => void load());
    const unlistenProgress = listen<{ id: string; line: string }>("todo:progress", (event) => {
      setProgress((prev) => [...prev.slice(-(MAX_PROGRESS_LINES - 1)), event.payload.line]);
    });
    return () => {
      window.clearTimeout(initial);
      void unlistenChanged.then((fn) => fn());
      void unlistenProgress.then((fn) => fn());
    };
  }, [load]);

  const run = async (fn: () => Promise<unknown>) => {
    try {
      await fn();
      await load();
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const add = async (input: NewTodo) => {
    await todoAdd(input);
    if (autoRun && !queue.running) {
      await todoQueueStart();
    }
    await load();
  };

  const movePending = async (todo: Todo, delta: number) => {
    const ids = movePendingIds(todos, todo.id, delta);
    if (!ids) return;
    await run(() => todoReorder(ids));
  };

  const pendingCount = todos.filter((t) => t.status === "pending").length;
  const workshopRows = Array.from(
    todos.reduce((map, todo) => {
      const current = map.get(todo.projectDir) ?? {
        path: todo.projectDir,
        pending: 0,
        running: 0,
      };
      if (todo.status === "pending") current.pending += 1;
      if (todo.status === "running") current.running += 1;
      map.set(todo.projectDir, current);
      return map;
    }, new Map<string, { path: string; pending: number; running: number }>()),
  ).map(([, value]) => value);
  const basename = (path: string) => path.split(/[\\/]/).filter(Boolean).pop() ?? path;

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <PageHeader
        title="Tugas"
        description="Antrean tugas yang dieksekusi hop berurutan (1 dalam satu waktu)."
      >
        <Button
          variant={autoRun ? "default" : "outline"}
          size="sm"
          onClick={() => {
            const next = !autoRun;
            setAutoRun(next);
            localStorage.setItem("opencode-todo.todo.autoRun", next ? "1" : "0");
          }}
        >
          {autoRun ? <ZapIcon data-icon="inline-start" /> : <ZapOffIcon data-icon="inline-start" />}
          Auto-run
        </Button>
        <Button variant="outline" size="sm" onClick={() => setFormOpen(true)}>
          <PlusIcon data-icon="inline-start" />
          Todo baru
        </Button>
        <Button
          size="sm"
          disabled={queue.running || pendingCount === 0}
          onClick={() => {
            localStorage.setItem(QUEUE_ACTIVE_KEY, "1");
            void run(() => todoQueueStart());
          }}
        >
          <PlayIcon data-icon="inline-start" />
          {queue.running ? (queue.paused ? "Dijeda" : "Berjalan…") : "Start antrean"}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!queue.running || queue.paused}
          onClick={() => void run(() => todoQueuePause())}
        >
          <PauseIcon data-icon="inline-start" />
          Pause
        </Button>
      </PageHeader>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Aksi gagal</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {queue.paused && (
        <Alert>
          <AlertTitle>Antrean dijeda</AlertTitle>
          <AlertDescription>
            Todo yang sedang berjalan diselesaikan dulu, lalu antrean berhenti.
          </AlertDescription>
        </Alert>
      )}

      {workshopRows.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {workshopRows.map((row) => (
            <Badge key={row.path} variant="outline" className="gap-1.5">
              <FolderIcon className="size-3" />
              {basename(row.path)}
              {row.pending > 0 && (
                <span className="text-muted-foreground">· {row.pending} antre</span>
              )}
              {row.running > 0 && <span className="text-primary">· jalan</span>}
            </Badge>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2">
          {[0, 1, 2, 3].map((index) => (
            <Card key={index} className="min-h-0 w-[290px] min-w-[260px] flex-1 gap-2 p-3">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-24 w-full" />
            </Card>
          ))}
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 gap-3 overflow-x-auto pb-2">
          {COLUMNS.map((column) => {
            const items = itemsForColumn(todos, column);
            return (
              <Card key={column.id} className="min-h-0 w-[290px] min-w-[260px] flex-1 gap-0 py-0">
                <CardHeader className="border-b px-3 py-2.5">
                  <CardTitle className="flex items-center justify-between text-xs font-medium tracking-wide text-muted-foreground uppercase">
                    <span
                      className={cn(
                        column.id === "running" && "text-primary",
                        column.id === "done" && "text-primary",
                        column.id === "failed" && "text-destructive",
                      )}
                    >
                      {column.label}
                    </span>
                    <Badge variant="secondary">{items.length}</Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto p-2">
                  {column.id === "running" && progress.length > 0 && (
                    <pre className="max-h-36 overflow-auto rounded-lg bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap text-muted-foreground">
                      {progress.join("\n")}
                    </pre>
                  )}
                  {items.length === 0 && (
                    <p className="px-1 py-3 text-xs text-muted-foreground">Kosong.</p>
                  )}
                  {items.map((todo) => (
                    <TodoCard
                      key={todo.id}
                      todo={todo}
                      onMoveUp={
                        todo.status === "pending" ? () => void movePending(todo, -1) : undefined
                      }
                      onMoveDown={
                        todo.status === "pending" ? () => void movePending(todo, 1) : undefined
                      }
                      canMoveUp={column.id === "queue" && items.indexOf(todo) > 0}
                      canMoveDown={column.id === "queue" && items.indexOf(todo) < items.length - 1}
                      onRetry={() => void run(() => todoRetry(todo.id))}
                      onDelete={() => setDeleteId(todo.id)}
                    />
                  ))}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      <TodoForm open={formOpen} onAdd={add} onClose={() => setFormOpen(false)} />
      <ConfirmDialog
        open={deleteId !== null}
        title="Hapus tugas"
        message="Hapus tugas ini dari antrean? Aksi ini tidak bisa dibatalkan."
        confirmLabel="Hapus"
        danger
        onConfirm={() => {
          const id = deleteId;
          setDeleteId(null);
          if (id) void run(() => todoDelete(id));
        }}
        onCancel={() => setDeleteId(null)}
      />
    </div>
  );
}
