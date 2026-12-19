import { ChevronRightIcon, FolderIcon, ListTodoIcon, PlusIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { Todo } from "@/lib/invoke";

export type TodoWorkspaceRow = {
  path: string;
  name: string;
  pending: number;
  running: number;
  done: number;
  failed: number;
  total: number;
};

type TodoWorkspaceListProps = {
  rows: TodoWorkspaceRow[];
  onOpen: (path: string) => void;
  onAdd: (path: string) => void;
  todos: Todo[];
};

export function TodoWorkspaceList({ rows, onOpen, onAdd, todos }: TodoWorkspaceListProps) {
  if (rows.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center">
        <FolderIcon className="size-6 text-muted-foreground" />
        <p className="text-sm font-medium">Belum ada ruang kerja</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Tambahkan ruang kerja di halaman Chat, lalu tugas di folder itu akan dikelompokkan di
          sini.
        </p>
      </div>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {rows.map((row) => {
        const doneRatio = row.total > 0 ? Math.round((row.done / row.total) * 100) : 0;
        const latest = todos
          .filter((todo) => todo.projectDir === row.path)
          .slice()
          .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""))[0];
        return (
          <Card key={row.path} size="sm" className="transition-colors hover:border-primary/30">
            <CardContent className="flex flex-col gap-3">
              <div className="flex items-start gap-2.5">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <FolderIcon className="size-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="truncate text-sm font-semibold">{row.name}</span>
                  <span className="truncate font-mono text-[11px] text-muted-foreground">
                    {row.path}
                  </span>
                </div>
                <Badge variant="secondary" className="shrink-0">
                  {row.total} tugas
                </Badge>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <span className="rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground">
                  {row.pending} antre
                </span>
                <span
                  className={cn(
                    "rounded-md px-1.5 py-0.5",
                    row.running > 0
                      ? "bg-primary/15 text-primary"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {row.running} jalan
                </span>
                <span className="rounded-md bg-emerald-500/10 px-1.5 py-0.5 text-emerald-600 dark:text-emerald-400">
                  {row.done} selesai
                </span>
                {row.failed > 0 && (
                  <span className="rounded-md bg-destructive/10 px-1.5 py-0.5 text-destructive">
                    {row.failed} gagal
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${doneRatio}%` }}
                  />
                </div>
                <span className="text-[11px] text-muted-foreground">
                  {row.total > 0 ? `${doneRatio}% selesai` : "Belum ada tugas"}
                  {latest ? ` · terakhir: ${latest.title}` : ""}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" className="flex-1" onClick={() => onOpen(row.path)}>
                  <ListTodoIcon data-icon="inline-start" />
                  Buka kanban
                  <ChevronRightIcon className="ml-auto size-3.5" />
                </Button>
                <Button variant="outline" size="sm" onClick={() => onAdd(row.path)}>
                  <PlusIcon data-icon="inline-start" />
                  Tugas
                </Button>
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
