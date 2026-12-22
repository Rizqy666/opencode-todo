import { useCallback, useEffect, useState } from "react";
import { GitBranchIcon, RefreshCwIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  gitCommit,
  gitDiff,
  gitRestore,
  gitStage,
  gitStatus,
  gitUnstage,
  type GitFile,
  type GitStatus,
  workshopList,
  type Workshop,
} from "@/lib/invoke";
import { cn } from "@/lib/utils";
import { GitChangesCard } from "./GitChangesCard";
import { GitCommitDiffCard } from "./GitCommitDiffCard";

const WORKSPACE_KEY = "opencode-todo.git.workspace";

export default function GitView() {
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [workspaceId, setWorkspaceId] = useState<string>(
    () => localStorage.getItem(WORKSPACE_KEY) ?? "",
  );
  const [status, setStatus] = useState<GitStatus | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<GitFile | null>(null);
  const [diff, setDiff] = useState("");
  const [diffLoading, setDiffLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [restoreTarget, setRestoreTarget] = useState<GitFile | null>(null);

  const workshop = workshops.find((item) => item.id === workspaceId) ?? null;
  const directory = workshop?.path ?? "";

  useEffect(() => {
    workshopList()
      .then((list) => {
        setWorkshops(list);
        if (!list.some((item) => item.id === localStorage.getItem(WORKSPACE_KEY)) && list[0]) {
          setWorkspaceId(list[0].id);
          localStorage.setItem(WORKSPACE_KEY, list[0].id);
        }
      })
      .catch((err: unknown) => setError(String(err)));
  }, []);

  const refresh = useCallback(async () => {
    if (!directory) {
      setStatus(null);
      return;
    }
    setLoading(true);
    try {
      const next = await gitStatus(directory);
      setStatus(next);
      setError(null);
      setSelected((prev) =>
        prev ? (next.files.find((file) => file.path === prev.path) ?? null) : null,
      );
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, [directory]);

  useEffect(() => {
    const timer = window.setTimeout(() => void refresh(), 0);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  const loadDiff = useCallback(
    async (file: GitFile) => {
      if (!directory) return;
      setSelected(file);
      setDiffLoading(true);
      try {
        setDiff(await gitDiff(directory, file.path, file.staged));
      } catch (err: unknown) {
        setDiff(String(err));
      } finally {
        setDiffLoading(false);
      }
    },
    [directory],
  );

  const runAction = async (action: () => Promise<{ ok: boolean; output: string }>, label: string) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await action();
      if (result.ok) toast.add({ title: label, description: result.output || "ok", type: "success" });
      else toast.add({ title: `${label} gagal`, description: result.output, type: "error" });
      await refresh();
      if (selected) await loadDiff(selected);
    } catch (err: unknown) {
      toast.add({ title: `${label} gagal`, description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const stagedCount = status?.files.filter((file) => file.staged).length ?? 0;
  const unstagedCount = status?.files.filter((file) => !file.staged && file.status !== "?").length ?? 0;
  const untrackedCount = status?.files.filter((file) => file.status === "?").length ?? 0;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Git"
        description="Status, diff, stage, commit, dan restore file per ruang kerja."
      >
        <Button variant="outline" size="sm" onClick={() => void refresh()} disabled={loading}>
          <RefreshCwIcon data-icon="inline-start" className={cn(loading && "animate-spin")} />
          Muat ulang
        </Button>
      </PageHeader>

      <div className="flex flex-wrap items-center gap-2">
        <Select
          value={workspaceId}
          onValueChange={(next) => {
            if (typeof next !== "string") return;
            setWorkspaceId(next);
            localStorage.setItem(WORKSPACE_KEY, next);
            setSelected(null);
            setDiff("");
          }}
        >
          <SelectTrigger size="sm" className="w-64">
            <SelectValue placeholder="Pilih ruang kerja">
              {workshop?.name ?? "Pilih ruang kerja"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {workshops.map((item) => (
                <SelectItem key={item.id} value={item.id}>
                  {item.name}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        {status?.isRepo && (
          <>
            <Badge variant="outline" className="gap-1 font-mono text-[11px]">
              <GitBranchIcon className="size-3" />
              {status.branch || "(detached)"}
            </Badge>
            <Badge variant="secondary">{stagedCount} di-stage</Badge>
            <Badge variant="secondary">{unstagedCount} belum di-stage</Badge>
            <Badge variant="outline">{untrackedCount} file baru</Badge>
          </>
        )}
        {workshop && (
          <span className="min-w-0 truncate font-mono text-[11px] text-muted-foreground">
            {workshop.path}
          </span>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Gagal</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {workshops.length === 0 && (
        <Alert>
          <AlertTitle>Belum ada ruang kerja</AlertTitle>
          <AlertDescription>Tambah ruang kerja di menu Chat terlebih dahulu.</AlertDescription>
        </Alert>
      )}
      {directory && loading && !status && <Skeleton className="h-48" />}
      {status && !status.isRepo && (
        <Alert>
          <AlertTitle>Bukan repo git</AlertTitle>
          <AlertDescription>Folder workspace ini belum diinisialisasi git.</AlertDescription>
        </Alert>
      )}

      {status?.isRepo && (
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)]">
          <GitChangesCard
            directory={directory}
            status={status}
            selected={selected}
            busy={busy}
            onSelect={(file) => void loadDiff(file)}
            onStageToggle={(file) =>
              void runAction(
                () =>
                  file.staged
                    ? gitUnstage(directory, [file.path])
                    : gitStage(directory, [file.path]),
                file.staged ? "Unstage" : "Stage",
              )
            }
            onStageAll={() =>
              void runAction(
                () => gitStage(directory, status.files.map((file) => file.path)),
                "Stage semua",
              )
            }
            onRestore={(file) => setRestoreTarget(file)}
          />
          <div className="flex min-w-0 flex-col gap-4">
            <GitCommitDiffCard
              selected={selected}
              diff={diff}
              diffLoading={diffLoading}
              message={message}
              stagedCount={stagedCount}
              busy={busy}
              onMessageChange={setMessage}
              onCommit={() =>
                void runAction(async () => {
                  const result = await gitCommit(directory, message.trim());
                  if (result.ok) setMessage("");
                  return result;
                }, "Commit")
              }
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={restoreTarget !== null}
        title="Kembalikan file"
        message={`Buang perubahan pada "${restoreTarget?.path ?? ""}" dan kembalikan ke HEAD? Perubahan yang belum di-commit akan hilang.`}
        confirmLabel="Kembalikan"
        danger
        onConfirm={() => {
          const target = restoreTarget;
          setRestoreTarget(null);
          if (target) void runAction(() => gitRestore(directory, target.path), "Restore");
        }}
        onCancel={() => setRestoreTarget(null)}
      />
    </div>
  );
}
