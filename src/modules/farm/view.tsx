import { useCallback, useEffect, useState } from "react";
import { RefreshCwIcon, SproutIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { getFarmStatus, type FarmStatus } from "@/lib/invoke";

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

export default function FarmView() {
  const [status, setStatus] = useState<FarmStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    try {
      setStatus(await getFarmStatus());
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(true), 3_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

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
      <PageHeader
        title="Farm"
        description="Pool akun TokenHarbor, harvest, guard, dan status runner."
      >
        <Button variant="outline" size="sm" disabled={refreshing} onClick={() => void load(true)}>
          {refreshing ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RefreshCwIcon data-icon="inline-start" />
          )}
          Refresh
        </Button>
      </PageHeader>

      {loading || !status ? (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
          <Skeleton className="h-28" />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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
              value={status.runner?.running ? "Aktif" : "Berhenti"}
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
                <Badge variant={status.runner?.running ? "default" : "secondary"}>
                  {status.runner?.running ? "running" : "idle"}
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
                <span className="text-muted-foreground">Update terakhir</span>
                <span className="font-mono">{formatAge(status.runnerAgeSeconds)}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5 sm:col-span-2">
                <span className="text-muted-foreground">Pool file</span>
                <span className="min-w-0 truncate font-mono text-xs">{status.poolFile}</span>
              </div>
              <div className="flex justify-between gap-2 border-b py-1.5 sm:col-span-2">
                <span className="text-muted-foreground">Harvest file</span>
                <span className="min-w-0 truncate font-mono text-xs">{status.harvestFile}</span>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
