import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeftIcon,
  FolderIcon,
  PauseIcon,
  PlayIcon,
  PlusIcon,
  ZapIcon,
  ZapOffIcon,
} from "lucide-react";
import { listen } from "@tauri-apps/api/event";

import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAppInfo,
  isTauri,
  todoAdd,
  todoDelete,
  todoList,
  todoQueuePause,
  todoQueueStart,
  todoQueueStatus,
  todoReorder,
  todoRetry,
  workshopList,
  type NewTodo,
  type QueueSnapshot,
  type Todo,
  type Workshop,
} from "@/lib/invoke";
import { isHopAvailable } from "@/lib/hopMode";
import { openChatSession } from "@/lib/nav";
import { notify } from "@/lib/notify";
import { useAppSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { COLUMNS, itemsForColumn, movePendingIds } from "./board";
import { TodoCard } from "./TodoCard";
import { TodoForm } from "./TodoForm";
import { TodoWorkspaceList, type TodoWorkspaceRow } from "./TodoWorkspaceList";

const EMPTY_QUEUE: QueueSnapshot = { running: false, paused: false, current: null };
const MAX_PROGRESS_LINES = 150;

function basename(path: string) {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

export default function TodoView() {
  const t = useI18n();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [queue, setQueue] = useState<QueueSnapshot>(EMPTY_QUEUE);
  const [hopReady, setHopReady] = useState(true);
  const [progress, setProgress] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [formDir, setFormDir] = useState("");
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDir, setSelectedDir] = useState<string | null>(null);
  const [autoRun, setAutoRun] = useState(
    () => localStorage.getItem("opencode-todo.todo.autoRun") === "1",
  );
  const previousStatus = useRef(new Map<string, string>());
  const settings = useAppSettings();
  const resumedRef = useRef(false);
  const QUEUE_ACTIVE_KEY = "opencode-todo.todo.queueActive";

  const load = useCallback(
    async (manual = false) => {
      if (!isTauri()) {
        setLoading(false);
        return;
      }
      if (manual) setLoading(true);
      try {
        const [list, snap, ws, appInfo] = await Promise.all([
          todoList(),
          todoQueueStatus(),
          workshopList(),
          getAppInfo().catch(() => null),
        ]);
        const ready = isHopAvailable(appInfo);
        setHopReady(ready);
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
        setWorkshops(ws);
        setError(null);
        const hasPending = list.some((todo) => todo.status === "pending");
        if (snap.running) localStorage.setItem(QUEUE_ACTIVE_KEY, "1");
        else if (!hasPending) localStorage.removeItem(QUEUE_ACTIVE_KEY);
        if (!resumedRef.current) {
          resumedRef.current = true;
          if (
            ready &&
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
    },
    [settings.resumeQueue],
  );

  useEffect(() => {
    if (!isTauri()) return;
    const initial = window.setTimeout(() => void load(), 0);
    const unlistenChanged = listen("todo:changed", () => void load());
    const unlistenProgress = listen<{ id: string; line: string }>("todo:progress", (event) => {
      setProgress((prev) => [...prev.slice(-(MAX_PROGRESS_LINES - 1)), event.payload.line]);
    });
    const unlistenBudget = listen<number>("todo:budget", (event) => {
      void notify(
        "Budget harian tercapai",
        `Antrean dijeda. Biaya hari ini $${Number(event.payload).toFixed(4)}`,
      );
    });
    return () => {
      window.clearTimeout(initial);
      void unlistenChanged.then((fn) => fn());
      void unlistenProgress.then((fn) => fn());
      void unlistenBudget.then((fn) => fn());
    };
  }, [load]);

  useEffect(() => {
    const onQuick = () => {
      setFormDir("");
      setFormOpen(true);
    };
    window.addEventListener("opencode-todo.quick-todo", onQuick);
    return () => window.removeEventListener("opencode-todo.quick-todo", onQuick);
  }, []);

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
    if (autoRun && hopReady && !queue.running) {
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
  const workspaceRows: TodoWorkspaceRow[] = (() => {
    const map = new Map<string, TodoWorkspaceRow>();
    for (const workshop of workshops) {
      map.set(workshop.path, {
        path: workshop.path,
        name: workshop.name,
        pending: 0,
        running: 0,
        done: 0,
        failed: 0,
        total: 0,
      });
    }
    for (const todo of todos) {
      if (!map.has(todo.projectDir)) {
        map.set(todo.projectDir, {
          path: todo.projectDir,
          name: basename(todo.projectDir),
          pending: 0,
          running: 0,
          done: 0,
          failed: 0,
          total: 0,
        });
      }
      const row = map.get(todo.projectDir)!;
      row.total += 1;
      if (todo.status === "pending") row.pending += 1;
      else if (todo.status === "running") row.running += 1;
      else if (todo.status === "done") row.done += 1;
      else row.failed += 1;
    }
    return Array.from(map.values()).sort(
      (a, b) => b.running - a.running || b.pending - a.pending || b.total - a.total,
    );
  })();
  const activeWorkspace = workspaceRows.find((row) => row.path === selectedDir) ?? null;
  const visibleTodos = selectedDir
    ? todos.filter((todo) => todo.projectDir === selectedDir)
    : todos;

  return (
    <div className="flex h-full min-h-0 flex-col gap-4">
      <PageHeader title={t("todo.title")} description={t("todo.desc")}>
        <RefreshButton loading={loading} onRefresh={() => void load(true)} />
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
          {t("todo.autoRun")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setFormDir(selectedDir ?? "");
            setFormOpen(true);
          }}
        >
          <PlusIcon data-icon="inline-start" />
          {t("todo.new")}
        </Button>
        <Button
          size="sm"
          disabled={!hopReady || queue.running || pendingCount === 0}
          onClick={() => {
            localStorage.setItem(QUEUE_ACTIVE_KEY, "1");
            localStorage.removeItem("opencode-todo.todo.autoPaused");
            void run(() => todoQueueStart());
          }}
        >
          <PlayIcon data-icon="inline-start" />
          {queue.running ? (queue.paused ? "Dijeda" : "Berjalan…") : t("todo.startQueue")}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!queue.running || queue.paused}
          onClick={() => {
            localStorage.setItem("opencode-todo.todo.autoPaused", "1");
            void run(() => todoQueuePause());
          }}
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

      {loading ? (
        selectedDir ? (
          <div className="flex min-h-0 flex-1 justify-center gap-4 overflow-x-auto pb-2">
            {[0, 1, 2, 3].map((index) => (
              <Card
                key={index}
                className="min-h-0 w-[252px] min-w-[232px] max-w-[268px] flex-none gap-2 p-3"
              >
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-24 w-full" />
                <Skeleton className="h-24 w-full" />
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2].map((index) => (
              <Skeleton key={index} className="h-44" />
            ))}
          </div>
        )
      ) : selectedDir ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setSelectedDir(null)}>
              <ArrowLeftIcon data-icon="inline-start" />
              Semua ruang kerja
            </Button>
            <span className="flex items-center gap-1.5 text-sm font-medium">
              <FolderIcon className="size-4 text-muted-foreground" />
              {activeWorkspace?.name ?? basename(selectedDir)}
            </span>
            <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
              {selectedDir}
            </span>
            {activeWorkspace && <Badge variant="secondary">{activeWorkspace.total} tugas</Badge>}
          </div>
          <div className="flex min-h-0 flex-1 justify-center gap-4 overflow-x-auto pb-2">
            {COLUMNS.map((column) => {
              const items = itemsForColumn(visibleTodos, column);
              return (
                <Card
                  key={column.id}
                  className="min-h-0 w-[252px] min-w-[232px] max-w-[268px] flex-none gap-0 py-0"
                >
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
                        canMoveDown={
                          column.id === "queue" && items.indexOf(todo) < items.length - 1
                        }
                        onRetry={() => void run(() => todoRetry(todo.id))}
                        onDelete={() => setDeleteId(todo.id)}
                        onOpenChat={
                          todo.sessionId
                            ? () => {
                                openChatSession(todo.sessionId as string);
                              }
                            : undefined
                        }
                      />
                    ))}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </>
      ) : (
        <div className="min-h-0 flex-1 overflow-y-auto pr-1">
          <TodoWorkspaceList
            rows={workspaceRows}
            todos={todos}
            onOpen={(path) => setSelectedDir(path)}
            onAdd={(path) => {
              setFormDir(path);
              setFormOpen(true);
            }}
          />
        </div>
      )}

      <TodoForm
        key={`${formOpen ? "open" : "closed"}-${formDir}`}
        open={formOpen}
        onAdd={add}
        onClose={() => setFormOpen(false)}
        workspaces={workshops}
        initialDir={formDir}
      />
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
