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
          <CardDescription>
            {selected ? (selected.staged ? "staged" : "working tree") : "Pilih file di kiri"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {diffLoading ? (
            <Skeleton className="h-40" />
          ) : (
            <pre className="max-h-[520px] overflow-auto rounded-md bg-muted/40 p-3 font-mono text-[11px] leading-relaxed whitespace-pre">
              {diff || "Tidak ada diff."}
            </pre>
          )}
        </CardContent>
      </Card>
    </>
  );
}
