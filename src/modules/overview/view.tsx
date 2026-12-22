import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
import { estimateCost } from "@/lib/pricing";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  chatListSessions,
  getAppInfo,
  getFarmStatus,
  getServiceStatus,
  gretongAccounts,
  gretongStatus,
  isTauri,
  revealPath,
  todoList,
  type AppInfo,
  type ChatSession,
  type FarmStatus,
  type GretongAccounts,
  type GretongStatus,
  type ServiceStatus,
  type Todo,
} from "@/lib/invoke";
import { DailyBars, OverviewSkeleton, WorkspaceRank } from "./OverviewParts";
import { OverviewDetails } from "./OverviewDetails";
import { OverviewKpis } from "./OverviewKpis";
import { OverviewStatus } from "./OverviewStatus";

function pathLabel(path: string) {
  return path.split(/[\\/]/).filter(Boolean).pop() ?? path;
}

export default function OverviewView() {
  const t = useI18n();
  const [info, setInfo] = useState<AppInfo | null>(null);
  const [status, setStatus] = useState<ServiceStatus | null>(null);
  const [todos, setTodos] = useState<Todo[] | null>(null);
  const [farm, setFarm] = useState<FarmStatus | null>(null);
  const [gretong, setGretong] = useState<GretongStatus | null>(null);
  const [gretongPool, setGretongPool] = useState<GretongAccounts | null>(null);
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
      const [
        appInfo,
        serviceStatus,
        todoItems,
        farmStatus,
        chatSessions,
        gretongInfo,
        gretongAccountsData,
      ] = await Promise.all([
        getAppInfo(),
        getServiceStatus(),
        todoList(),
        getFarmStatus(),
        chatListSessions().catch(() => [] as ChatSession[]),
        gretongStatus().catch(() => null),
        gretongAccounts().catch(() => null),
      ]);
      setInfo(appInfo);
      setStatus(serviceStatus);
      setTodos(todoItems);
      setFarm(farmStatus);
      setSessions(chatSessions);
      setGretong(gretongInfo);
      setGretongPool(gretongAccountsData);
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

  const todoTotal = pending + running + done + failed;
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
          <OverviewStatus status={status} farm={farm} gretong={gretong} gretongPool={gretongPool} />
          <OverviewKpis
            totalTokens={totalTokens}
            sessionCount={sessionList.length}
            tokensCache={tokensCache}
            tokensIn={tokensIn}
            tokensOut={tokensOut}
            totalCost={totalCost}
            todoTotal={todoTotal}
            pending={pending}
            running={running}
            done={done}
            failed={failed}
            daily={daily}
          />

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

          <OverviewDetails
            tokensIn={tokensIn}
            tokensOut={tokensOut}
            tokensCache={tokensCache}
            totalTokens={totalTokens}
            totalCost={totalCost}
            info={info}
            onRevealPath={(kind: string) => void revealPath(kind)}
          />
        </>
      )}
    </div>
  );
}
