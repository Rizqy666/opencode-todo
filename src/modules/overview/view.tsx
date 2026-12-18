import { useEffect, useState } from "react";
import { RefreshCwIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  chatListSessions,
  getAppInfo,
  getFarmStatus,
  getServiceStatus,
  isTauri,
  todoList,
  type AppInfo,
  type ChatSession,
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
  const [sessions, setSessions] = useState<ChatSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!isTauri()) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [appInfo, serviceStatus, todoItems, farmStatus, chatSessions] = await Promise.all([
        getAppInfo(),
        getServiceStatus(),
        todoList(),
        getFarmStatus(),
        chatListSessions().catch(() => [] as ChatSession[]),
      ]);
      setInfo(appInfo);
      setStatus(serviceStatus);
      setTodos(todoItems);
      setFarm(farmStatus);
      setSessions(chatSessions);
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
        <AlertTitle>Gagal memuat ringkasan</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  if (loading || !info || !status || !todos || !farm || !sessions) {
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
  const totalCost = sessions.reduce((sum, session) => sum + session.cost, 0);
  const tokensIn = sessions.reduce((sum, session) => sum + session.tokensInput, 0);
  const tokensOut = sessions.reduce((sum, session) => sum + session.tokensOutput, 0);
  const tokensCache = sessions.reduce((sum, session) => sum + session.tokensCacheRead, 0);
  const totalTokens = tokensIn + tokensOut;
  const workspaceUsage = Array.from(
    sessions.reduce((map, session) => {
      const key = session.directory ?? "(tanpa workspace)";
      const current = map.get(key) ?? { tokens: 0, cost: 0, sessions: 0 };
      current.tokens += session.tokensInput + session.tokensOutput;
      current.cost += session.cost;
      current.sessions += 1;
      map.set(key, current);
      return map;
    }, new Map<string, { tokens: number; cost: number; sessions: number }>()),
  )
    .map(([path, value]) => ({
      path,
      label: path.split(/[\\/]/).filter(Boolean).pop() ?? path,
      ...value,
    }))
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, 5);
  const formatTokens = (value: number) =>
    value >= 1_000_000
      ? `${(value / 1_000_000).toFixed(1)}M`
      : value >= 1_000
        ? `${(value / 1_000).toFixed(1)}k`
        : String(value);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ringkasan"
        description={`${info.name} v${info.version} — desktop modular untuk opencode-hop.`}
      >
        <Button variant="outline" size="sm" onClick={() => void load()}>
          <RefreshCwIcon data-icon="inline-start" />
          Muat ulang
        </Button>
      </PageHeader>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard
          label="Service hop"
          value={status.online ? "Aktif" : "Offline"}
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
          label="Token"
          value={formatTokens(totalTokens)}
          hint={`${sessions.length} sesi · cache ${formatTokens(tokensCache)}`}
        />
        <StatCard label="Biaya" value={`$${totalCost.toFixed(4)}`} hint="total cost sesi hop" />
        <StatCard
          label="Tugas"
          value={`${pending + running}`}
          hint={`${pending} antre · ${running} jalan · ${done} selesai`}
        />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Rincian token & biaya</CardTitle>
          <CardDescription>Akumulasi seluruh sesi hop.</CardDescription>
        </CardHeader>
        <CardContent>
          <InfoRow
            label="Token masuk (in)"
            value={`${formatTokens(tokensIn)} (${tokensIn.toLocaleString("id-ID")})`}
          />
          <InfoRow
            label="Token keluar (out)"
            value={`${formatTokens(tokensOut)} (${tokensOut.toLocaleString("id-ID")})`}
          />
          <InfoRow
            label="Cache read"
            value={`${formatTokens(tokensCache)} (${tokensCache.toLocaleString("id-ID")})`}
          />
          <InfoRow
            label="Total token"
            value={`${formatTokens(totalTokens)} (${totalTokens.toLocaleString("id-ID")})`}
          />
          <InfoRow label="Estimasi biaya" value={`$${totalCost.toFixed(4)}`} />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Penggunaan per ruang kerja</CardTitle>
          <CardDescription>Token dan biaya 5 ruang kerja teratas.</CardDescription>
        </CardHeader>
        <CardContent>
          {workspaceUsage.length === 0 && (
            <p className="text-sm text-muted-foreground">Belum ada sesi.</p>
          )}
          {workspaceUsage.map((row) => (
            <div
              key={row.path}
              className="flex items-center justify-between gap-3 border-b py-2 text-sm last:border-b-0"
            >
              <span className="min-w-0 flex-1 truncate">{row.label}</span>
              <span className="shrink-0 font-mono text-xs text-muted-foreground">
                {formatTokens(row.tokens)} tok
              </span>
              <span className="w-20 shrink-0 text-right font-mono text-xs">
                $${row.cost.toFixed(4)}
              </span>
            </div>
          ))}
        </CardContent>
      </Card>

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
