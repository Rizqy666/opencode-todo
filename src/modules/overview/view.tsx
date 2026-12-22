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
import { useI18n } from "@/lib/i18n";
import { estimateCost, formatUsd } from "@/lib/pricing";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  chatListSessions,
  getAppInfo,
  getFarmStatus,
  getServiceStatus,
  isTauri,
  revealPath,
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
  const t = useI18n();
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
  const sessionCost = (session: ChatSession) =>
    estimateCost(session.model, {
      input: session.tokensInput,
      output: session.tokensOutput,
      cacheRead: session.tokensCacheRead,
    }).total;
  const totalCost = sessionList.reduce((sum, session) => sum + sessionCost(session), 0);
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
      current.cost += sessionCost(session);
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
  const missingSetup = [
    !info?.hopBinExists ? `binary hop tidak ada di ${info?.paths.hopBin}` : "",
    !info?.serviceFileExists ? `config service tidak ada di ${info?.paths.serviceFile}` : "",
    !info?.hopDbExists ? `DB hop tidak ada di ${info?.paths.hopDb}` : "",
  ].filter(Boolean);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title={t("overview.title")}
        description={`${info?.name ?? "opencode-todo"} v${info?.version ?? "?"} · ${t("overview.desc")}`}
      >
        <RefreshButton loading={loading} onRefresh={() => void load(true)} />
      </PageHeader>

      {loading || !info || !status || !todos || !farm || !sessions ? (
        <OverviewSkeleton />
      ) : (
        <>
          {missingSetup.length > 0 && (
            <Alert>
              <AlertTitle>Setup opencode-hop belum lengkap</AlertTitle>
              <AlertDescription>
                <ul className="mt-1 list-disc pl-4 text-xs">
                  {missingSetup.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                Pasang opencode-hop dan jalankan service-nya, lalu muat ulang halaman ini.
              </AlertDescription>
            </Alert>
          )}
          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-sm">
                <LandmarkIcon className="size-4 text-muted-foreground" />
                {t("overview.status")}
              </CardTitle>
              <CardDescription>{t("overview.statusDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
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

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <KpiCard
              icon={MessageSquareIcon}
              label={t("overview.tokens")}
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
              label={t("overview.cost")}
              value={formatUsd(totalCost)}
              detail="Akumulasi seluruh sesi hop"
            >
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                <CoinsIcon className="size-3.5" />
                rata-rata ${formatUsd(sessionList.length ? totalCost / sessionList.length : 0)} /
                sesi
              </div>
            </KpiCard>
            <KpiCard
              icon={ListTodoIcon}
              label={t("overview.tasks")}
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
              label={t("overview.activeToday")}
              value={String(daily[6]?.sessions ?? 0)}
              detail={`${daily.reduce((sum, d) => sum + d.sessions, 0)} sesi dalam 7 hari`}
            />
          </div>

          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="flex flex-col lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-sm">{t("overview.activity")}</CardTitle>
                <CardDescription>{t("overview.activityDesc")}</CardDescription>
              </CardHeader>
              <CardContent>
                <DailyBars data={daily} />
              </CardContent>
            </Card>
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-sm">{t("overview.workspaces")}</CardTitle>
                <CardDescription>{t("overview.workspacesDesc")}</CardDescription>
              </CardHeader>
              <CardContent>
                <WorkspaceRank rows={workspaceUsage} />
              </CardContent>
            </Card>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card className="flex flex-col">
              <CardHeader>
                <CardTitle className="text-sm">{t("overview.tokenDetail")}</CardTitle>
                <CardDescription>{t("overview.tokenDetailDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-1 flex-col gap-4">
                <div className="flex flex-col gap-3">
                  {[
                    {
                      label: "Masuk (in)",
                      value: tokensIn,
                      className: "bg-sky-500",
                      hint: "prompt + konteks terkirim",
                    },
                    {
                      label: "Keluar (out)",
                      value: tokensOut,
                      className: "bg-primary",
                      hint: "balasan agen",
                    },
                    {
                      label: "Cache read",
                      value: tokensCache,
                      className: "bg-emerald-500",
                      hint: "konteks dari cache",
                    },
                  ].map((row) => {
                    const totalAll = tokensIn + tokensOut + tokensCache;
                    const percent = totalAll > 0 ? Math.round((row.value / totalAll) * 100) : 0;
                    return (
                      <div key={row.label} className="flex flex-col gap-1.5">
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="flex items-center gap-2 text-sm">
                            <span className={`size-2 shrink-0 rounded-full ${row.className}`} />
                            <span className="font-medium">{row.label}</span>
                            <span className="text-[11px] text-muted-foreground">{row.hint}</span>
                          </span>
                          <span className="flex shrink-0 items-baseline gap-2">
                            <span className="font-mono text-sm font-semibold">
                              {formatTokens(row.value)}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {percent}%
                            </span>
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className={`h-full rounded-full ${row.className}`}
                            style={{ width: `${Math.max(2, percent)}%` }}
                          />
                        </div>
                        <span className="font-mono text-[10px] text-muted-foreground">
                          {row.value.toLocaleString("id-ID")} token
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-auto flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2 text-xs">
                  <span className="text-muted-foreground">Total token (in + out)</span>
                  <span className="font-mono font-semibold">
                    {formatTokens(totalTokens)} · {formatUsd(totalCost)}
                  </span>
                </div>
              </CardContent>
            </Card>

            <OverviewCard>
              <CardHeader>
                <CardTitle className="text-sm">{t("overview.hopPaths")}</CardTitle>
                <CardDescription>{t("overview.hopPathsDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-2 sm:grid-cols-2">
                <MiniStat
                  label="Hop binary"
                  value={info.paths.hopBin}
                  onReveal={() => void revealPath("hopBin")}
                />
                <MiniStat
                  label="Config"
                  value={info.paths.configDir}
                  onReveal={() => void revealPath("configDir")}
                />
                <MiniStat
                  label="Data"
                  value={info.paths.dataDir}
                  onReveal={() => void revealPath("dataDir")}
                />
                <MiniStat
                  label="DB hop"
                  value={info.paths.hopDb}
                  onReveal={() => void revealPath("hopDb")}
                />
                <MiniStat
                  label="Service config"
                  value={info.paths.serviceFile}
                  onReveal={() => void revealPath("serviceFile")}
                />
                <MiniStat
                  label="App data"
                  value={info.paths.appDataDir}
                  onReveal={() => void revealPath("appDataDir")}
                />
              </CardContent>
            </OverviewCard>
          </div>
        </>
      )}
    </div>
  );
}
