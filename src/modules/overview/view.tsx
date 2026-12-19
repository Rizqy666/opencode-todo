import { useCallback, useEffect, useState } from "react";
import {
  ActivityIcon,
  CoinsIcon,
  DatabaseIcon,
  LandmarkIcon,
  ListTodoIcon,
  MessageSquareIcon,
  ServerIcon,
  SproutIcon,
  WalletIcon,
} from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import {
  Card as OverviewCard,
  DailyBars,
  formatTokens,
  KpiCard,
  MiniStat,
  OverviewSkeleton,
  SegmentBar,
  StatusTile,
  WorkspaceRank,
} from "./OverviewParts";

function pathLabel(path: string) {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

export default function OverviewView() {
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [status, setStatus] = useState<ServiceStatus | null>(null);
  const [todos, setTodos] = useState<Todo[] | null>(null);
  const [farm, setFarm] = useState<FarmStatus | null>(null);
  const [sessions, setSessions] = useState<ChatSession[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (manual = false) => {
    if (!isTauri()) {
      setLoading(false);
      return;
    }
    if (manual) setLoading(true);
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
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(initial);
  }, [load]);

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

  const pending = todos?.filter((t) => t.status === "pending").length ?? 0;
  const running = todos?.filter((t) => t.status === "running").length ?? 0;
  const done = todos?.filter((t) => t.status === "done").length ?? 0;
  const failed = todos?.filter((t) => ["failed", "blocked"].includes(t.status)).length ?? 0;
  const sessionList = sessions ?? [];
  const totalCost = sessionList.reduce((sum, session) => sum + session.cost, 0);
  const tokensIn = sessionList.reduce((sum, session) => sum + session.tokensInput, 0);
  const tokensOut = sessionList.reduce((sum, session) => sum + session.tokensOutput, 0);
  const tokensCache = sessionList.reduce((sum, session) => sum + session.tokensCacheRead, 0);
  const totalTokens = tokensIn + tokensOut;

  const dayList = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setHours(0, 0, 0, 0);
    date.setDate(date.getDate() - (6 - index));
    return date;
  });
  const daily = dayList.map((date) => {
    const start = date.getTime();
    const end = start + 24 * 60 * 60 * 1000;
    const items = sessionList.filter((session) => {
      const stamp = session.updatedAt || session.createdAt;
      const ms = stamp < 10_000_000_000 ? stamp * 1000 : stamp;
      return ms >= start && ms < end;
    });
    return {
      label: date.toLocaleDateString("id-ID", { weekday: "short" }),
      sessions: items.length,
      tokens: items.reduce((sum, s) => sum + s.tokensInput + s.tokensOutput, 0),
    };
  });

  const workspaceUsage = Array.from(
    sessionList.reduce((map, session) => {
      const key = session.directory ?? "(tanpa workspace)";
      const current = map.get(key) ?? { tokens: 0, cost: 0, sessions: 0 };
      current.tokens += session.tokensInput + session.tokensOutput;
      current.cost += session.cost;
      current.sessions += 1;
      map.set(key, current);
      return map;
    }, new Map<string, { tokens: number; cost: number; sessions: number }>()),
  )
    .map(([path, value]) => ({ path, label: pathLabel(path), ...value }))
    .sort((a, b) => b.tokens - a.tokens)
    .slice(0, 6);

  const farmStalled = Boolean(
    farm && (!farm.runner?.running || (farm.lastIngestAgeSeconds ?? 0) > 600),
  );
  const todoTotal = pending + running + done + failed;
  const serviceOnline = Boolean(status?.online);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ringkasan"
        description={`${info?.name ?? "opencode-todo"} v${info?.version ?? "?"} · desktop modular opencode-hop.`}
      >
        <RefreshButton loading={loading} onRefresh={() => void load(true)} />
      </PageHeader>

      {loading || !info || !status || !todos || !farm || !sessions ? (
        <OverviewSkeleton />
      ) : (
        <>
          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <LandmarkIcon className="size-4 text-muted-foreground" />
                Status sistem
              </CardTitle>
              <CardDescription>Kondisi layanan hop, farm, dan provider saat ini.</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
              <StatusTile
                icon={ServerIcon}
                label="Layanan hop"
                value={serviceOnline ? "Aktif" : "Mati"}
                detail={serviceOnline ? status.url : (status.error ?? "service tidak merespons")}
                tone={serviceOnline ? "ok" : "bad"}
              />
              <StatusTile
                icon={SproutIcon}
                label="Farm runner"
                value={farm.runner?.running ? (farmStalled ? "Stagnan" : "Berjalan") : "Berhenti"}
                detail={
                  farm.runner
                    ? `+${farm.runner.added} akun · guard ${farm.guardBad}`
                    : "farm-runner.json belum ada"
                }
                tone={farmStalled ? "warn" : "ok"}
              />
              <StatusTile
                icon={DatabaseIcon}
                label="Pool akun"
                value={`${farm.poolTotal} key`}
                detail={`${farm.poolThk} thk · harvest ${farm.harvestTotal}`}
                tone={farm.poolTotal > 0 ? "ok" : "muted"}
              />
              <StatusTile
                icon={ActivityIcon}
                label="Provider"
                value={`${status.providers.length} aktif`}
                detail={status.providers.map((p) => p.name).join(", ") || "belum ada provider"}
                tone={status.providers.length > 0 ? "ok" : "warn"}
              />
            </CardContent>
          </Card>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={MessageSquareIcon}
              label="Token terpakai"
              value={formatTokens(totalTokens)}
              detail={`${sessionList.length} sesi · cache ${formatTokens(tokensCache)}`}
            >
              <SegmentBar
                segments={[
                  { label: "Masuk", value: tokensIn, className: "bg-sky-500" },
                  { label: "Keluar", value: tokensOut, className: "bg-primary" },
                  { label: "Cache", value: tokensCache, className: "bg-emerald-500" },
                ]}
              />
            </KpiCard>
            <KpiCard
              icon={WalletIcon}
              label="Estimasi biaya"
              value={`$${totalCost.toFixed(4)}`}
              detail="Akumulasi seluruh sesi hop"
            >
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <CoinsIcon className="size-3.5" />
                rata-rata ${(sessionList.length ? totalCost / sessionList.length : 0).toFixed(4)} /
                sesi
              </div>
            </KpiCard>
            <KpiCard
              icon={ListTodoIcon}
              label="Tugas"
              value={String(todoTotal)}
              detail={`${pending} antre · ${running} jalan · ${done} selesai`}
            >
              <SegmentBar
                segments={[
                  { label: "Antre", value: pending, className: "bg-amber-500" },
                  { label: "Jalan", value: running, className: "bg-primary" },
                  { label: "Selesai", value: done, className: "bg-emerald-500" },
                  { label: "Gagal", value: failed, className: "bg-destructive" },
                ]}
              />
            </KpiCard>
            <KpiCard
              icon={ActivityIcon}
              label="Sesi aktif hari ini"
              value={String(daily[6]?.sessions ?? 0)}
              detail={`${daily.reduce((sum, d) => sum + d.sessions, 0)} sesi dalam 7 hari`}
            />
          </div>

          <div className="grid gap-3 lg:grid-cols-5">
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-sm">Aktivitas 7 hari</CardTitle>
                <CardDescription>Sesi hop per hari.</CardDescription>
              </CardHeader>
              <CardContent>
                <DailyBars data={daily} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-sm">Ruang kerja teratas</CardTitle>
                <CardDescription>Token dan biaya per workspace.</CardDescription>
              </CardHeader>
              <CardContent>
                <WorkspaceRank rows={workspaceUsage} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-3 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Rincian token</CardTitle>
                <CardDescription>Akumulasi seluruh sesi hop.</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-4">
                <div className="grid gap-2 sm:grid-cols-3">
                  <MiniStat
                    label="Masuk (in)"
                    value={formatTokens(tokensIn)}
                    hint={tokensIn.toLocaleString("id-ID")}
                  />
                  <MiniStat
                    label="Keluar (out)"
                    value={formatTokens(tokensOut)}
                    hint={tokensOut.toLocaleString("id-ID")}
                  />
                  <MiniStat
                    label="Cache read"
                    value={formatTokens(tokensCache)}
                    hint={tokensCache.toLocaleString("id-ID")}
                  />
                </div>
                <SegmentBar
                  legend
                  segments={[
                    { label: "Masuk", value: tokensIn, className: "bg-sky-500" },
                    { label: "Keluar", value: tokensOut, className: "bg-primary" },
                    { label: "Cache", value: tokensCache, className: "bg-emerald-500" },
                  ]}
                />
              </CardContent>
            </Card>

            <OverviewCard>
              <CardHeader>
                <CardTitle className="text-sm">Lokasi hop</CardTitle>
                <CardDescription>
                  Path yang dipakai aplikasi untuk membaca data hop.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                <MiniStat label="Hop binary" value={info.paths.hopBin} />
                <MiniStat label="Config" value={info.paths.configDir} />
                <MiniStat label="Data" value={info.paths.dataDir} />
                <MiniStat label="DB hop" value={info.paths.hopDb} />
                <MiniStat label="Service config" value={info.paths.serviceFile} />
                <MiniStat label="App data" value={info.paths.appDataDir} />
              </CardContent>
            </OverviewCard>
          </div>
        </>
      )}
    </div>
  );
}
