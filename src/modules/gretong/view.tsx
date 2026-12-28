import { useCallback, useEffect, useState } from "react";
import { KeyRoundIcon, ScrollTextIcon, TriangleAlertIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { ReadableLogList } from "@/components/ReadableLogList";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { gretongAccounts, gretongStatus, logsTail, type GretongAccounts, type GretongStatus } from "@/lib/invoke";
import { GretongProxyCard } from "./GretongProxyCard";

function formatBytes(bytes: number) {
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

function formatTime(ms: number | null) {
  if (!ms) return "—";
  return new Date(ms).toLocaleTimeString("id-ID", { hour12: false });
}

export default function GretongView() {
  const [status, setStatus] = useState<GretongStatus | null>(null);
  const [accounts, setAccounts] = useState<GretongAccounts | null>(null);
  const [logs, setLogs] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const [nextStatus, nextAccounts, nextLogs] = await Promise.all([
        gretongStatus(),
        gretongAccounts().catch(() => null),
        logsTail("gretong", 120).catch(() => []),
      ]);
      setStatus(nextStatus);
      setAccounts(nextAccounts);
      setLogs(nextLogs);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(true), 5000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Gretong" description="Gateway model free-tier lokal + farm akun dari opencode-hop upstream.">
        <RefreshButton
          loading={loading || refreshing}
          onRefresh={() => {
            setLoading(true);
            void load(true);
          }}
        />
      </PageHeader>

      {loading || !status ? (
        <Skeleton className="h-40" />
      ) : !status.installed ? (
        <Alert variant="destructive">
          <TriangleAlertIcon />
          <AlertTitle>Gretong belum terpasang</AlertTitle>
          <AlertDescription>
            Binary gretong tidak ditemukan di %LOCALAPPDATA%\Programs\gretong. Jalankan installer
            gretong dulu.
          </AlertDescription>
        </Alert>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Card size="sm">
              <CardHeader>
                <CardDescription>Layanan Gretong</CardDescription>
                <CardTitle className="text-2xl font-semibold">
                  {status.running ? "Berjalan" : "Berhenti"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] text-muted-foreground">
                  {status.running ? `API 127.0.0.1:${status.port}` : status.statusText || "tidak aktif"}
                </p>
              </CardContent>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardDescription>Farm di config</CardDescription>
                <CardTitle className="text-2xl font-semibold">
                  {status.farmingEnabled ? "Aktif" : "Nonaktif"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] text-muted-foreground">
                  {status.routes} exit route · {status.models.length} model
                </p>
              </CardContent>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardDescription>Akun di pool Gretong</CardDescription>
                <CardTitle className="text-2xl font-semibold">
                  {accounts ? `${accounts.total} slot` : "—"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] text-muted-foreground">
                  {accounts ? `${accounts.active} aktif · ${formatBytes(accounts.poolBytes)}` : "belum ada data"}
                </p>
              </CardContent>
            </Card>
            <Card size="sm">
              <CardHeader>
                <CardDescription>Versi</CardDescription>
                <CardTitle className="text-2xl font-semibold">{status.version ?? "—"}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] text-muted-foreground">update pool {formatTime(accounts?.poolUpdatedAt ?? null)}</p>
              </CardContent>
            </Card>
          </div>

          <GretongProxyCard />

          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <KeyRoundIcon className="size-4 text-muted-foreground" />
                Slot / key didapat
                <Badge variant="outline">{accounts ? `${accounts.active} aktif / ${accounts.total}` : "belum ada"}</Badge>
              </CardTitle>
              <CardDescription>
                Slot akun dari <code>slots.json</code> + model yang dipakai dari <code>catalog.json</code>;
                key aslinya terenkripsi di <code>~/.gretong/store/pool.enc</code> (dimask).
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-1">
              {!accounts || accounts.accounts.length === 0 ? (
                <p className="py-3 text-sm text-muted-foreground">Belum ada akun Gretong.</p>
              ) : (
                accounts.accounts.map((account) => (
                  <div
                    key={account.slot}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-md border-b px-1.5 py-1.5 last:border-b-0"
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Badge variant={account.active ? "default" : "secondary"}>grt</Badge>
                      <span className="truncate font-mono text-xs">{account.masked}</span>
                    </span>
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="truncate font-mono text-[11px] text-muted-foreground">
                        {account.models.length > 0
                          ? account.models.map((model) => `@grt/${model}`).join(", ")
                          : "belum dipakai model"}
                      </span>
                      <Badge variant={account.active ? "default" : "secondary"}>
                        {account.active ? "aktif" : "nonaktif"}
                      </Badge>
                    </span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ScrollTextIcon className="size-4 text-muted-foreground" />
                Log Gretong (serve.out)
              </CardTitle>
              <CardDescription>Event farm diterjemahkan; baris mentah tetap ditampilkan.</CardDescription>
            </CardHeader>
            <CardContent>
              <ReadableLogList lines={logs} emptyText="Belum ada log serve.out." maxHeightClass="max-h-[45vh]" />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
