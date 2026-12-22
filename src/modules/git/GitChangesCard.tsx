import { Undo2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { GitFile, GitStatus } from "@/lib/invoke";
import { cn } from "@/lib/utils";

function statusTitle(status: string): string {
  if (status === "?") return "File baru (belum di-stage)";
  if (status.includes("A")) return "Ditambahkan";
  if (status.includes("D")) return "Dihapus";
  if (status.includes("R")) return "Nama berubah";
  if (status.includes("M")) return "Diubah";
  return status;
}

function statusClass(status: string) {
  if (status.includes("?")) return "border-primary/40 text-primary";
  if (status.includes("D")) return "border-destructive/50 text-destructive";
  if (status.includes("A")) return "border-emerald-500/50 text-emerald-500";
  if (status.includes("M")) return "border-amber-500/50 text-amber-500";
  return "text-muted-foreground";
}

type GitChangesCardProps = {
  directory: string;
  status: GitStatus;
  selected: GitFile | null;
  busy: boolean;
  onSelect: (file: GitFile) => void;
  onStageToggle: (file: GitFile) => void;
  onStageAll: () => void;
  onRestore: (file: GitFile) => void;
};

export function GitChangesCard({
  directory,
  status,
  selected,
  busy,
  onSelect,
  onStageToggle,
  onStageAll,
  onRestore,
}: GitChangesCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <span>Perubahan ({status.files.length})</span>
          {status.files.length > 0 && (
            <Button size="sm" variant="outline" disabled={busy} onClick={onStageAll}>
              Stage semua
            </Button>
          )}
        </CardTitle>
        <CardDescription className="font-mono text-[11px]">{directory}</CardDescription>
      </CardHeader>
      <CardContent className="flex max-h-[460px] flex-col gap-1 overflow-y-auto">
        {status.files.length === 0 && (
          <p className="py-6 text-center text-sm text-muted-foreground">Working tree bersih.</p>
        )}
        {status.files.map((file) => (
          <div
            key={file.path}
            className={cn(
              "flex items-center gap-2 rounded-md border px-2 py-1.5",
              selected?.path === file.path && "border-primary/40 bg-primary/5",
            )}
          >
            <Badge
              variant="outline"
              title={statusTitle(file.status)}
              className={cn("w-8 justify-center font-mono text-[10px]", statusClass(file.status))}
            >
              {file.status}
            </Badge>
            <button
              type="button"
              className="min-w-0 flex-1 truncate text-left font-mono text-xs hover:underline"
              title={file.path}
              onClick={() => onSelect(file)}
            >
              {file.path}
            </button>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-2 text-[11px]"
              disabled={busy}
              onClick={() => onStageToggle(file)}
            >
              {file.staged ? "Unstage" : "Stage"}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="h-6 px-1.5 text-destructive"
              disabled={busy || file.status === "?"}
              title="Kembalikan file ke HEAD"
              onClick={() => onRestore(file)}
            >
              <Undo2Icon className="size-3.5" />
            </Button>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
