import { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClockIcon, ScrollTextIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { cronList, cronLogTail, cronRun, type CronTask } from "@/lib/invoke";
import { cn } from "@/lib/utils";
import { CronTaskCard } from "./CronTaskCard";
import { isFailed } from "./format";

const LOG_SOURCES = [
  { value: "cron", label: "cron.log (semua job)" },
  { value: "night-apply", label: "night-apply.log (OCI)" },
];

function CronLogRow({ line }: { line: string }) {
  const parts = line.split(" | ");
  if (parts.length >= 4) {
    const [time, source, status, ...rest] = parts;
    const bad = /fail|error|gagal/i.test(status);
    const warn = /skip|wait|warn|tunggu/i.test(status) || /rate limited/i.test(rest.join(" "));
    return (
      <div className="flex items-start gap-2 rounded-md px-1.5 py-1 hover:bg-background/60">
        <span className="w-36 shrink-0 font-mono text-[10px] text-muted-foreground">{time}</span>
        <Badge
          variant={bad ? "destructive" : "secondary"}
          className={cn(
            "h-4 shrink-0 justify-center px-1 text-[9px]",
            warn && "border-amber-500/40 text-amber-600 dark:text-amber-400",
          )}
        >
          {status}
        </Badge>
        <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
          {source.trim()}
        </span>
        <span className="min-w-0 flex-1 break-words text-foreground/90">{rest.join(" | ")}</span>
      </div>
    );
  }
  const bracket = line.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (bracket) {
    const [, time, message] = bracket;
    const bad = /gagal|fail|error/i.test(message);
    const warn = /rate limited|tunggu|attempt/i.test(message);
    return (
      <div className="flex items-start gap-2 rounded-md px-1.5 py-1 hover:bg-background/60">
        <span className="w-36 shrink-0 font-mono text-[10px] text-muted-foreground">{time}</span>
        <span
          className={cn(
            "min-w-0 flex-1 break-words",
            bad
              ? "text-destructive"
              : warn
                ? "text-amber-600 dark:text-amber-400"
                : "text-foreground/90",
          )}
        >
          {message}
        </span>
      </div>
    );
  }
  return (
    <p className="px-1.5 py-1 font-mono text-[11px] break-words text-muted-foreground">{line}</p>
  );
}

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
                  />
                ))}
              </div>
            )}
          </div>

          <Card>
            <CardHeader className="gap-3">
              <CardTitle className="flex flex-wrap items-center gap-2">
                <ScrollTextIcon className="size-4 text-muted-foreground" />
                Log cron
                <Badge variant="secondary">{logs?.length ?? 0} baris</Badge>
              </CardTitle>
              <CardDescription>
                Sumber log: <code>~/.oci/cron.log</code> (semua job) dan{" "}
                <code>~/.oci/night-apply.log</code>. Auto-refresh tiap 10 detik.
              </CardDescription>
              <Select
                value={logSource}
                onValueChange={(next) => typeof next === "string" && setLogSource(next)}
              >
                <SelectTrigger size="sm" className="w-56">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {LOG_SOURCES.map((item) => (
                      <SelectItem key={item.value} value={item.value}>
                        {item.label}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent>
              {logs === null ? (
                <Skeleton className="h-40" />
              ) : (
                <div className="log-scroll flex max-h-[50vh] min-h-40 flex-col gap-0.5 overflow-auto rounded-lg border bg-muted/20 p-2 font-mono text-[11px] leading-relaxed">
                  {logs.length === 0 && (
                    <p className="p-2 text-muted-foreground">Log masih kosong.</p>
                  )}
                  {logs.map((line, index) => (
                    <CronLogRow key={index} line={line} />
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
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
    </div>
  );
}
