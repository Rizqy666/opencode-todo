import { useCallback, useEffect, useState } from "react";
import {
  GlobeIcon,
  KeyRoundIcon,
  PlayIcon,
  RotateCwIcon,
  ServerIcon,
  SquareIcon,
} from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  getServiceStatus,
  runServiceAction,
  type ServiceAction,
  type ServiceStatus,
} from "@/lib/invoke";

type PendingAction = ServiceAction | null;

const ACTIONS: {
  action: ServiceAction;
  label: string;
  busyLabel: string;
  danger: boolean;
  message: string;
  icon: typeof PlayIcon;
  onlineOnly?: boolean;
  offlineOnly?: boolean;
}[] = [
  {
    action: "start",
    label: "Mulai",
    busyLabel: "Memulai…",
    danger: false,
    message: "Start service hop sekarang?",
    icon: PlayIcon,
    offlineOnly: true,
  },
  {
    action: "restart",
    label: "Mulai ulang",
    busyLabel: "Memulai ulang…",
    danger: true,
    message: "Restart service hop? Sesi hop yang berjalan akan terputus sebentar.",
    icon: RotateCwIcon,
    onlineOnly: true,
  },
  {
    action: "stop",
    label: "Hentikan",
    busyLabel: "Menghentikan…",
    danger: true,
    message: "Stop service hop? Chat dan todo yang berjalan akan berhenti.",
    icon: SquareIcon,
    onlineOnly: true,
  },
];

export default function ServiceView({ embedded = false }: { embedded?: boolean } = {}) {
  const [status, setStatus] = useState<ServiceStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<PendingAction>(null);
  const [busyAction, setBusyAction] = useState<ServiceAction | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const next = await getServiceStatus();
      setStatus(next);
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void refresh(), 0);
    const timer = window.setInterval(() => void refresh(), 5000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [refresh]);

  const runAction = async (action: ServiceAction) => {
    setPending(null);
    setBusyAction(action);
    try {
      const result = await runServiceAction(action);
      if (result.ok) {
        toast.add({ title: "Service", description: result.message, type: "success" });
      } else {
        toast.add({ title: "Service gagal", description: result.message, type: "error" });
      }
    } catch (err: unknown) {
      toast.add({ title: "Service gagal", description: String(err), type: "error" });
    } finally {
      setBusyAction(null);
      void refresh();
    }
  };

  const pendingMeta = ACTIONS.find((a) => a.action === pending);
  const visibleActions = status
    ? ACTIONS.filter((item) => (status.online ? !item.offlineOnly : !item.onlineOnly))
    : [];

  return (
    <div className="flex flex-col gap-5">
      {!embedded && (
        <PageHeader title="Layanan" description="Status service hop lokal dan kontrol lifecycle.">
          <RefreshButton
            loading={refreshing}
            onRefresh={() => {
              setStatus(null);
              void refresh();
            }}
          />
        </PageHeader>
      )}

      {error && (
        <Alert variant="destructive">
          <AlertTitle>Gagal memuat status</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ServerIcon className="size-4 text-muted-foreground" />
            Service hop
            {status && (
              <Badge variant={status.online ? "default" : "destructive"} className="gap-1.5">
                <span className="relative flex size-2">
                  {status.online && (
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
                  )}
                  <span className="relative inline-flex size-2 rounded-full bg-current" />
                </span>
                {status.online ? "Aktif" : "Mati"}
              </Badge>
            )}
          </CardTitle>
          <CardDescription>Layanan lokal yang melayani chat, API, dan tool hop.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          {!status && <Skeleton className="h-5 w-64" />}
          {status && (
            <>
              <div className="flex items-center gap-2 font-mono text-xs text-muted-foreground">
                <GlobeIcon className="size-3.5" />
                {status.url}
              </div>
              {status.error && !status.online && (
                <Alert>
                  <AlertTitle>Layanan tidak merespons</AlertTitle>
                  <AlertDescription>{status.error}</AlertDescription>
                </Alert>
              )}
              <Separator />
              <div className="flex flex-wrap items-center gap-2">
                {visibleActions.map((item) => {
                  const isBusy = busyAction === item.action;
                  return (
                    <Button
                      key={item.action}
                      variant={item.action === "stop" ? "destructive" : "outline"}
                      size="sm"
                      disabled={busyAction !== null}
                      onClick={() => setPending(item.action)}
                    >
                      {isBusy ? (
                        <Spinner data-icon="inline-start" />
                      ) : (
                        <item.icon data-icon="inline-start" />
                      )}
                      {isBusy ? item.busyLabel : item.label}
                    </Button>
                  );
                })}
                <span className="ml-auto text-xs text-muted-foreground">
                  {busyAction
                    ? "Menunggu service…"
                    : status.online
                      ? "Layanan siap menerima permintaan"
                      : "Layanan sedang berhenti"}
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <section className="flex flex-col gap-3">
        <h2 className="text-sm font-medium text-muted-foreground">Provider aktif</h2>
        {status?.online && status.providers.length === 0 && (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <KeyRoundIcon />
              </EmptyMedia>
              <EmptyTitle>Belum ada provider</EmptyTitle>
              <EmptyDescription>
                Layanan aktif, tapi tidak ada provider yang dilaporkan.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {status?.online && status.providers.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {status.providers.map((p) => (
              <Card key={p.id} size="sm">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2">
                    <span className="truncate">{p.name}</span>
                    <Badge variant={p.activation === "enabled" ? "default" : "secondary"}>
                      {p.activation}
                    </Badge>
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">{p.id}</CardDescription>
                </CardHeader>
                <CardContent className="flex flex-col gap-1.5 text-xs">
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <KeyRoundIcon className="size-3.5 shrink-0" />
                    <span className="font-mono">{p.apiKeyMasked || "—"}</span>
                  </div>
                  <div className="truncate font-mono text-muted-foreground">{p.baseUrl || "—"}</div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
        {status && !status.online && (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ServerIcon />
              </EmptyMedia>
              <EmptyTitle>Layanan mati</EmptyTitle>
              <EmptyDescription>Mulai layanan dulu untuk melihat provider aktif.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
      </section>

      <ConfirmDialog
        open={pending !== null}
        title={pendingMeta?.label ?? ""}
        message={pendingMeta?.message ?? ""}
        confirmLabel={pendingMeta?.label}
        danger={pendingMeta?.danger}
        onConfirm={() => {
          if (pending) void runAction(pending);
        }}
        onCancel={() => setPending(null)}
      />
    </div>
  );
}
