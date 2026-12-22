import { useCallback, useEffect, useState } from "react";
import { BotIcon, PauseIcon, PlayIcon, TriangleAlertIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  gretongAccounts,
  gretongDoctor,
  gretongModels,
  gretongStart,
  gretongStatus,
  gretongStop,
  type GretongAccounts,
  type GretongStatus,
} from "@/lib/invoke";
import { GretongAccountsCard } from "./GretongAccountsCard";
import { GretongLogsCard } from "./GretongLogs";

export default function GretongView() {
  const [status, setStatus] = useState<GretongStatus | null>(null);
  const [models, setModels] = useState<string[]>([]);
  const [accounts, setAccounts] = useState<GretongAccounts | null>(null);
  const [doctor, setDoctor] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState<"start" | "stop" | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    try {
      const next = await gretongStatus();
      setStatus(next);
      setModels(next.running ? await gretongModels().catch(() => []) : []);
      setAccounts(await gretongAccounts().catch(() => null));
    } catch (err: unknown) {
      toast.add({ title: "Gagal memuat Gretong", description: String(err), type: "error" });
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

  const apply = async (next: "start" | "stop") => {
    setConfirm(null);
    setBusy(true);
    try {
      const result = next === "start" ? await gretongStart() : await gretongStop();
      toast.add({
        title: result.ok
          ? next === "start"
            ? "Gretong dimulai"
            : "Gretong dihentikan"
          : "Aksi Gretong gagal",
        description: result.message,
        type: result.ok ? "success" : "error",
      });
      await load(true);
    } catch (err: unknown) {
      toast.add({ title: "Aksi Gretong gagal", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const runDoctor = async () => {
    try {
      setDoctor(await gretongDoctor());
    } catch (err: unknown) {
      toast.add({ title: "Doctor gagal", description: String(err), type: "error" });
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Gretong"
        description="Gateway model free-tier lokal (OpenAI-compatible) dengan farm akun sendiri."
      >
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
          <Alert>
            <AlertTitle>Hanya satu farm aktif</AlertTitle>
            <AlertDescription>
              Memulai farm Gretong otomatis menjeda Farm TH; melanjutkan Farm TH otomatis
              menghentikan Gretong. Endpoint API: <code>{status.apiUrl}</code>
            </AlertDescription>
          </Alert>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Card size="sm">
              <CardHeader>
                <CardDescription>Layanan Gretong</CardDescription>
                <CardTitle className="text-2xl font-semibold">
                  {status.running ? "Berjalan" : "Berhenti"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] text-muted-foreground">
                  {status.running
                    ? `API aktif di 127.0.0.1:${status.port}`
                    : "Tidak ada proses gretong yang melayani API saat ini."}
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
                  {status.farmingEnabled
                    ? "Farm akan berjalan saat layanan dinyalakan."
                    : "farming_enabled=false di config Gretong."}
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
                  {accounts
                    ? `${accounts.active} aktif · pool.enc ${accounts.poolBytes} byte`
                    : "Belum ada data akun."}
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                <BotIcon className="size-4 text-muted-foreground" />
                Layanan Gretong
                <Badge variant={status.running ? "default" : "secondary"}>
                  {status.running ? "berjalan" : "berhenti"}
                </Badge>
                {status.version && <Badge variant="outline">{status.version}</Badge>}
              </CardTitle>
              <CardDescription>
                Gateway lokal di port {status.port}; panel dan model @grt/* tersedia saat layanan
                berjalan.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {status.running ? (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => setConfirm("stop")}
                  >
                    {busy ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <PauseIcon data-icon="inline-start" />
                    )}
                    Stop Gretong
                  </Button>
                ) : (
                  <Button size="sm" disabled={busy} onClick={() => setConfirm("start")}>
                    {busy ? (
                      <Spinner data-icon="inline-start" />
                    ) : (
                      <PlayIcon data-icon="inline-start" />
                    )}
                    Mulai farm Gretong
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => void runDoctor()}>
                  Doctor
                </Button>
              </div>
              <div className="flex flex-col gap-1 text-xs">
                <span className="text-muted-foreground">Status</span>
                <pre className="overflow-x-auto rounded-md bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap">
                  {status.statusText || "(kosong)"}
                </pre>
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">Model @grt/* terdaftar</span>
                <div className="flex flex-wrap gap-1.5">
                  {models.length === 0 && (
                    <span className="text-xs text-muted-foreground">
                      Belum ada model — farm butuh waktu atau cek Doctor/log.
                    </span>
                  )}
                  {models.map((model) => (
                    <Badge key={model} variant="outline" className="font-mono text-[10px]">
                      {model}
                    </Badge>
                  ))}
                </div>
              </div>
              {doctor && (
                <pre className="max-h-56 overflow-auto rounded-md bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap">
                  {doctor}
                </pre>
              )}
            </CardContent>
          </Card>

          <GretongAccountsCard data={accounts} />

          <GretongLogsCard running={status.running} />
        </>
      )}

      <ConfirmDialog
        open={confirm === "start"}
        title="Mulai farm Gretong?"
        message="Farm TH (watchdog + runner) akan dijeda otomatis supaya hanya satu farm yang aktif. Gretong akan mulai farming akun dan membuka gateway di 127.0.0.1:20218."
        confirmLabel="Mulai"
        onConfirm={() => void apply("start")}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        open={confirm === "stop"}
        title="Stop Gretong?"
        message="Layanan gretong dan farming-nya akan dihentikan. Farm TH tetap dijeda sampai kamu menekan Lanjutkan farm di halaman Farm TH."
        confirmLabel="Stop"
        danger
        onConfirm={() => void apply("stop")}
        onCancel={() => setConfirm(null)}
      />
    </div>
  );
}
