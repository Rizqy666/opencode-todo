import { useCallback, useEffect, useRef, useState } from "react";
import { RefreshCwIcon, SproutIcon, TriangleAlertIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { farmLogTail, farmRestartRunner, getFarmStatus, type FarmStatus } from "@/lib/invoke";
import { FarmLogPanel } from "./FarmLogPanel";
import { FarmPauseButton } from "./FarmPauseButton";
import { claimFarmAutoRestart, isFarmStalled } from "@/lib/farm";
import { notify } from "@/lib/notify";
import { useAppSettings } from "@/lib/settings";

function formatAge(seconds: number | null): string {
  if (seconds === null) return "—";
  if (seconds < 60) return `${seconds} dtk lalu`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  return `${hours} jam lalu`;
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-2xl font-semibold tracking-tight">{value}</CardTitle>
      </CardHeader>
      {hint && (
        <CardContent>
          <p className="text-xs text-muted-foreground">{hint}</p>
        </CardContent>
      )}
    </Card>
  );
}

export default function FarmView({ embedded = false }: { embedded?: boolean } = {}) {
  const [status, setStatus] = useState<FarmStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [restarting, setRestarting] = useState(false);
  const [recentLog, setRecentLog] = useState<string[]>([]);
  const stalledRef = useRef(false);
  const settings = useAppSettings();
  const stalled = Boolean(status && isFarmStalled(status));

  const load = useCallback(
    async (quiet = false) => {
      if (quiet) setRefreshing(true);
      try {
        const [next, tail] = await Promise.all([
          getFarmStatus(),
          farmLogTail(16).catch(() => [] as string[]),
        ]);
        setStatus(next);
        setRecentLog(tail);
        const isStalled = !next.paused && isFarmStalled(next);
        if (isStalled && !stalledRef.current) {
          void notify(
            "Farm stagnan",
            "Runner tidak menambah akun lebih dari 10 menit. Buka Farm untuk restart.",
          );
        }
        stalledRef.current = isStalled;
        if (isStalled && settings.autoRestartFarm) {
          if (claimFarmAutoRestart()) {
            void farmRestartRunner()
              .then((result) => {
                toast.add({
                  title: result.ok ? "Farm direstart otomatis" : "Auto-restart gagal",
                  description: result.message,
                  type: result.ok ? "success" : "error",
                });
              })
              .catch(() => {});
          }
        }
        setError(null);
      } catch (err: unknown) {
        setError(String(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [settings.autoRestartFarm],
  );

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(true), 3_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load, settings.autoRestartFarm]);

  const restartRunner = async () => {
    setRestarting(true);
    try {
      const result = await farmRestartRunner();
      toast.add({
        title: result.ok ? "Runner direstart" : "Restart gagal",
        description: result.message,
        type: result.ok ? "success" : "error",
      });
      await load(true);
    } finally {
      setRestarting(false);
    }
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat farm</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {!embedded && (
        <PageHeader
          title="Farm"
          description="Pool akun TokenHarbor, harvest, guard, dan status runner."
        >
          <RefreshButton
            loading={loading || refreshing}
            onRefresh={() => {
              setLoading(true);
              void load(true);
            }}
          />
        </PageHeader>
      )}

      {stalled && (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>Farm stagnan</AlertTitle>
          <AlertDescription>
            Runner {status?.runner?.running ? "jalan" : "berhenti"}, progres terakhir{" "}
            {formatAge(status?.lastIngestAgeSeconds ?? null)}. Mulai ulang runner atau cek log.
          </AlertDescription>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={restarting}
              onClick={() => void restartRunner()}
            >
              {restarting ? (
                <Spinner data-icon="inline-start" />
              ) : (
                <RefreshCwIcon data-icon="inline-start" />
              )}
              Restart runner
            </Button>
          </div>
        </Alert>
      )}

      {loading || !status ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Stat
              label="Akun pool (thk)"
              value={String(status.poolThk)}
              hint={`${status.poolTotal} baris total · ${status.poolOther} lain`}
            />
            <Stat
              label="Harvest (unik)"
              value={String(status.harvestTotal)}
              hint="key unik di file harvest"
            />
            <Stat
              label="Guard"
              value={String(status.guardBad)}
              hint="key diblok guard (long-term bad)"
            />
            <Stat
              label="Runner"
              value={status.paused ? "Dijeda" : status.runner?.running ? "Aktif" : "Berhenti"}
              hint={
                status.runner
                  ? `+${status.runner.added} akun · ${formatAge(status.runnerAgeSeconds)}`
                  : "farm-runner.json belum ada"
              }
            />
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <SproutIcon className="size-4 text-muted-foreground" />
                Runner farm
                <Badge
                  variant={
                    status.paused
                      ? "destructive"
                      : status.runner?.running
                        ? "default"
                        : "secondary"
                  }
                >
                  {status.paused ? "dijeda" : status.runner?.running ? "berjalan" : "siaga"}
                </Badge>
              </CardTitle>
              <CardDescription>Status proses harvest TokenHarbor (slot 1).</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm sm:grid-cols-2">
              <div className="flex justify-between gap-2 border-b py-1.5">
                <span className="text-muted-foreground">PID</span>
                <span className="font-mono">{status.runner?.pid ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5">
                <span className="text-muted-foreground">Attempts</span>
                <span className="font-mono">{status.runner?.attempts ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5">
                <span className="text-muted-foreground">Pool thk saat ini</span>
                <span className="font-mono">{status.runner?.poolThk ?? "—"}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5">
                <span className="text-muted-foreground">Update runner</span>
                <span className="font-mono">{formatAge(status.runnerAgeSeconds)}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5">
                <span className="text-muted-foreground">Ingest terakhir</span>
                <span className="font-mono">{formatAge(status.lastIngestAgeSeconds)}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5 sm:col-span-2">
                <span className="text-muted-foreground">Berkas pool</span>
                <span className="min-w-0 truncate font-mono text-xs">{status.poolFile}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5 sm:col-span-2">
                <span className="text-muted-foreground">Berkas harvest</span>
                <span className="min-w-0 truncate font-mono text-xs">{status.harvestFile}</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-2 sm:col-span-2">
                <FarmPauseButton paused={status.paused} onChanged={() => void load(true)} />
                <span className="text-xs text-muted-foreground">
                  {status.paused
                    ? "Watchdog dinonaktifkan; farm tidak mencoba sampai dilanjutkan."
                    : "Jeda menghentikan runner + watchdog tanpa menghapus pool."}
                </span>
              </div>
            </CardContent>
          </Card>
        </>
      )}
      <FarmLogPanel recentLog={recentLog} />
    </div>
  );
}
