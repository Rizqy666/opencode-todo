import { DiffView } from "@/components/DiffView";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import type { GitFile } from "@/lib/invoke";

type GitCommitDiffCardProps = {
  selected: GitFile | null;
  diff: string;
  diffLoading: boolean;
  message: string;
  stagedCount: number;
  busy: boolean;
  onMessageChange: (value: string) => void;
  onCommit: () => void;
};

function statusLabel(file: GitFile): string {
  if (file.status === "?") return "file baru (belum di-stage)";
  if (file.staged) return "staged";
  return "working tree";
}

function diffStats(diff: string) {
  let added = 0;
  let removed = 0;
  for (const line of diff.split("\n")) {
    if (line.startsWith("+++") || line.startsWith("---")) continue;
    if (line.startsWith("+")) added += 1;
    else if (line.startsWith("-")) removed += 1;
  }
  return { added, removed };
}

export function GitCommitDiffCard({
  selected,
  diff,
  diffLoading,
  message,
  stagedCount,
  busy,
  onMessageChange,
  onCommit,
}: GitCommitDiffCardProps) {
  const stats = diffStats(diff);
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Commit</CardTitle>
          <CardDescription>{stagedCount} file di stage. Commit hanya file yang sudah di-stage.</CardDescription>
        </CardHeader>
        <CardContent className="flex gap-2">
          <Input
            value={message}
            onChange={(event) => onMessageChange(event.target.value)}
            placeholder="feat: deskripsi perubahan"
          />
          <Button disabled={busy || message.trim() === "" || stagedCount === 0} onClick={onCommit}>
            Commit
          </Button>
        </CardContent>
      </Card>
      <Card className="min-w-0">
        <CardHeader>
          <CardTitle className="truncate font-mono text-sm">
            {selected ? selected.path : "Diff"}
          </CardTitle>
          <CardDescription className="flex flex-wrap items-center gap-2">
            <span>{selected ? statusLabel(selected) : "Pilih file di kiri"}</span>
            {selected && diff.trim() !== "" && (
              <>
                <span className="text-emerald-600 dark:text-emerald-400">+{stats.added} baris</span>
                <span className="text-destructive">-{stats.removed} baris</span>
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {diffLoading ? (
            <Skeleton className="h-40" />
          ) : !selected ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Pilih file di daftar kiri untuk melihat perubahannya.
            </p>
          ) : diff.trim() === "" ? (
            <p className="py-10 text-center text-sm text-muted-foreground">
              Tidak ada perubahan teks untuk file ini.
            </p>
          ) : (
            <DiffView text={diff} maxHeightClass="max-h-[520px]" />
          )}
        </CardContent>
      </Card>
    </>
  );
}
