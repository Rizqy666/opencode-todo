import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClockIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { cronList, cronLogTail, cronRun, cronSetEnabled, cronStop, type CronTask } from "@/lib/invoke";
import { CronLogPanel } from "./CronLogPanel";
import { CronTaskCard } from "./CronTaskCard";
import { isFailed } from "./format";

export default function CronView() {
  const [tasks, setTasks] = useState<CronTask[] | null>(null);
  const [logs, setLogs] = useState<string[] | null>(null);
  const [logSource, setLogSource] = useState("cron");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [runTarget, setRunTarget] = useState<CronTask | null>(null);
  const [actionTarget, setActionTarget] = useState<{
    task: CronTask;
    kind: "pause" | "resume" | "stop";
  } | null>(null);

  const load = useCallback(
    async (manual = false, source = logSource) => {
      if (manual) {
        setRefreshing(true);
        setLoading(true);
      }
      try {
        const [list, tail] = await Promise.all([
          cronList(),
          cronLogTail(source, 150).catch(() => [] as string[]),
        ]);
        setTasks(list);
        setLogs(tail);
        setError(null);
      } catch (err: unknown) {
        setError(String(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [logSource],
  );

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(false), 10_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      cronLogTail(logSource, 150)
        .then(setLogs)
        .catch(() => {});
    }, 0);
    return () => window.clearTimeout(timer);
  }, [logSource]);

  const filtered = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    return (tasks ?? []).filter((task) => {
      if (!needle) return true;
      return (
        task.name.toLowerCase().includes(needle) ||
        task.path.toLowerCase().includes(needle) ||
        (task.description ?? "").toLowerCase().includes(needle)
      );
    });
  }, [tasks, filter]);

  const stats = useMemo(() => {
    const list = tasks ?? [];
    return {
      total: list.length,
      running: list.filter((task) => task.state === "Running").length,
      ready: list.filter((task) => task.state === "Ready").length,
      failed: list.filter(isFailed).length,
    };
  }, [tasks]);


  const executeAction = async () => {
    if (!actionTarget) return;
    const { task, kind } = actionTarget;
    setActionTarget(null);
    setBusy(`${task.path}${task.name}`);
    try {
      const message =
        kind === "stop"
          ? await cronStop(task.name, task.path)
          : await cronSetEnabled(task.name, task.path, kind === "resume");
      toast.add({
        title:
          kind === "stop" ? "Task dihentikan" : kind === "resume" ? "Task dilanjutkan" : "Task dijeda",
        description: message,
        type: "success",
      });
      window.setTimeout(() => void load(false), 800);
    } catch (err: unknown) {
      toast.add({ title: "Gagal mengubah task", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const executeRun = async () => {
    if (!runTarget) return;
    const target = runTarget;
    setRunTarget(null);
    setBusy(`${target.path}${target.name}`);
    try {
      const message = await cronRun(target.name, target.path);
      toast.add({ title: "Task dijalankan", description: message, type: "success" });
      window.setTimeout(() => void load(false), 1200);
    } catch (err: unknown) {
      toast.add({ title: "Gagal menjalankan task", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat jadwal</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Jadwal & Cron"
        description="Pantau scheduled task Windows (cron job) yang jalan dan akan datang, plus log cron."
      >
        <RefreshButton loading={loading || refreshing} onRefresh={() => void load(true)} />
      </PageHeader>

      {loading || tasks === null ? (
        <div className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[0, 1, 2, 3].map((item) => (
              <Skeleton key={item} className="h-20" />
            ))}
          </div>
          <Skeleton className="h-40" />
          <Skeleton className="h-56" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total task", value: stats.total, hint: "di luar folder Microsoft" },
              { label: "Sedang berjalan", value: stats.running, hint: "state Running" },
              { label: "Siap / terjadwal", value: stats.ready, hint: "state Ready" },
              { label: "Gagal terakhir", value: stats.failed, hint: "hasil run bukan 0" },
            ].map((item) => (
              <Card key={item.label} size="sm">
                <CardHeader>
                  <CardDescription>{item.label}</CardDescription>
                  <CardTitle className="text-2xl font-semibold">{item.value}</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-[11px] text-muted-foreground">{item.hint}</p>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <CalendarClockIcon className="size-4 text-muted-foreground" />
              <span className="text-sm font-medium">Task terjadwal</span>
              <Badge variant="secondary">{filtered.length}</Badge>
              <input
                value={filter}
                onChange={(event) => setFilter(event.target.value)}
                placeholder="Filter nama / path / deskripsi…"
                className="ml-auto h-8 w-full max-w-xs rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring"
              />
            </div>
            {filtered.length === 0 ? (
              <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                Tidak ada task yang cocok.
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {filtered.map((task) => (
                  <CronTaskCard
                    key={`${task.path}${task.name}`}
                    task={task}
                    busy={busy === `${task.path}${task.name}`}
                    onRun={setRunTarget}
                    onSetEnabled={(target, enabled) =>
                      setActionTarget({ task: target, kind: enabled ? "resume" : "pause" })
                    }
                    onStop={(target) => setActionTarget({ task: target, kind: "stop" })}
                  />
                ))}
              </div>
            )}
          </div>

          <CronLogPanel logs={logs} logSource={logSource} onLogSourceChange={setLogSource} />
        </>
      )}

      <ConfirmDialog
        open={runTarget !== null}
        title="Jalankan task sekarang"
        message={`Jalankan task "${runTarget?.name ?? ""}" sekarang? Task akan berjalan di latar Windows Task Scheduler.`}
        confirmLabel="Jalankan"
        onConfirm={() => void executeRun()}
        onCancel={() => setRunTarget(null)}
      />
      <ConfirmDialog
        open={actionTarget !== null}
        title={
          actionTarget?.kind === "stop"
            ? "Stop task yang sedang berjalan"
            : actionTarget?.kind === "resume"
              ? "Lanjutkan jadwal task"
              : "Jeda jadwal task"
        }
        message={
          actionTarget
            ? `${actionTarget.kind === "stop" ? "Hentikan" : actionTarget.kind === "resume" ? "Aktifkan lagi" : "Nonaktifkan"} task "${actionTarget.task.name}"? ` +
              (actionTarget.kind === "pause"
                ? "Task tidak akan berjalan otomatis sampai dilanjutkan."
                : actionTarget.kind === "stop"
                  ? "Proses yang sedang berjalan akan dihentikan."
                  : "Task akan kembali mengikuti jadwalnya.")
            : ""
        }
        confirmLabel={
          actionTarget?.kind === "stop"
            ? "Stop"
            : actionTarget?.kind === "resume"
              ? "Lanjutkan"
              : "Jeda"
        }
        danger={actionTarget?.kind === "stop" || actionTarget?.kind === "pause"}
        onConfirm={() => void executeAction()}
        onCancel={() => setActionTarget(null)}
      />
    </div>
  );
}
