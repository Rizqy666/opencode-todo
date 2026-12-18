import { useEffect, useState } from "react";
import { RefreshCwIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getAppInfo,
  getFarmStatus,
  getServiceStatus,
  isTauri,
  todoList,
  type AppInfo,
  type FarmStatus,
  type ServiceStatus,
  type Todo,
} from "@/lib/invoke";

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col gap-0.5 border-b py-2 last:border-b-0 sm:flex-row sm:items-baseline sm:gap-4">
      <span className="w-36 shrink-0 text-sm text-muted-foreground">{label}</span>
      <span className="min-w-0 font-mono text-xs break-all">{value}</span>
    </div>
  );
}

function StatCard({ label, value, hint }: { label: string; value: string; hint?: string }) {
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

export default function OverviewView() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [status, setStatus] = useState<ServiceStatus | null>(null);
  const [todos, setTodos] = useState<Todo[] | null>(null);
  const [farm, setFarm] = useState<FarmStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!isTauri()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [appInfo, serviceStatus, todoItems, farmStatus] = await Promise.all([
        getAppInfo(),
        getServiceStatus(),
        todoList(),
        getFarmStatus(),
      ]);
      setInfo(appInfo);
      setStatus(serviceStatus);
      setTodos(todoItems);
      setFarm(farmStatus);
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(initial);
  }, []);

  if (!isTauri()) {
    return (
      <p className="text-sm text-muted-foreground">Buka lewat window Tauri untuk melihat data.</p>
    );
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat overview</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (loading || !info || !status || !todos || !farm) {
    return (
      <div className="flex flex-col gap-4">
        <Skeleton className="h-10 w-56" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
        <Skeleton className="h-48" />
      </div>
    );
  }

  const pending = todos.filter((t) => t.status === "pending").length;
  const running = todos.filter((t) => t.status === "running").length;
  const done = todos.filter((t) => t.status === "done").length;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Overview"
        description={`${info.name} v${info.version} — desktop modular untuk opencode-hop.`}
      >
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCwIcon data-icon="inline-start" />
          Refresh
        </Button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Service hop"
          value={status.online ? "Online" : "Offline"}
          hint={status.online ? status.url : (status.error ?? "service tidak merespons")}
        />
        <StatCard
          label="Provider aktif"
          value={String(status.providers.length)}
          hint={status.providers.map((p) => p.name).join(", ") || "—"}
        />
        <StatCard
          label="Akun pool"
          value={String(farm.poolTotal)}
          hint={`${farm.poolThk} thk · harvest ${farm.harvestTotal}`}
        />
        <StatCard
          label="Farm"
          value={farm.runner?.running ? "Aktif" : "Berhenti"}
          hint={
            farm.runner
              ? `+${farm.runner.added} akun · guard ${farm.guardBad}`
              : "farm-runner.json belum ada"
          }
        />
        <StatCard
          label="Todo"
          value={`${pending + running}`}
          hint={`${pending} antre · ${running} jalan · ${done} selesai`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Lokasi hop
            <Badge variant="outline">v{info.version}</Badge>
          </CardTitle>
          <CardDescription>Path yang dipakai aplikasi untuk membaca data hop.</CardDescription>
        </CardHeader>
        <CardContent>
          <InfoRow label="Hop binary" value={info.paths.hopBin} />
          <InfoRow label="Config" value={info.paths.configDir} />
          <InfoRow label="Data" value={info.paths.dataDir} />
          <InfoRow label="DB hop" value={info.paths.hopDb} />
          <InfoRow label="Service config" value={info.paths.serviceFile} />
          <InfoRow label="App data" value={info.paths.appDataDir} />
        </CardContent>
      </Card>
    </div>
  );
}
