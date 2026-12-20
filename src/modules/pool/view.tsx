import { useCallback, useEffect, useState } from "react";
import { KeyRoundIcon, ShieldAlertIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  getPoolStatus,
  poolAutoRotate,
  poolSetAutoRotate,
  type AutoRotateStatus,
  type PoolStatus,
} from "@/lib/invoke";
import { RotationCard } from "./RotationCard";

type PoolViewProps = { embedded?: boolean };

export default function PoolView({ embedded = false }: PoolViewProps = {}) {
  const [status, setStatus] = useState<PoolStatus | null>(null);
  const [autoRotate, setAutoRotate] = useState<AutoRotateStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    try {
      const [nextStatus, nextAuto] = await Promise.all([
        getPoolStatus(),
        poolAutoRotate().catch(() => null),
      ]);
      setStatus(nextStatus);
      setAutoRotate(nextAuto);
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
    const timer = window.setInterval(() => void load(true), 10_000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  const toggleAutoRotate = async (enabled: boolean) => {
    try {
      const next = await poolSetAutoRotate(enabled);
      setAutoRotate(next);
      toast.add({
        title: enabled ? "Rotasi otomatis aktif" : "Rotasi otomatis nonaktif",
        description: `Tugas ${next.task}`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah rotasi otomatis", description: String(err), type: "error" });
    }
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat pool</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const content =
    loading || !status ? (
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((item) => (
            <Skeleton key={item} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-64" />
      </div>
    ) : (
      <div className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: "Total key pool", value: status.total, hint: "baris valid di tjk-pool.txt" },
            { label: "Key thk", value: status.thk, hint: "provider tokenharbor" },
            {
              label: "Kredensial hop",
              value: status.credentialCount,
              hint: "credential tokenharbor terdaftar",
            },
            {
              label: "Guard bad",
              value: status.guardBad.length,
              hint: "diblok guard (long-term)",
            },
          ].map((item) => (
            <Card key={item.label} size="sm">
              <CardHeader>
                <CardDescription>{item.label}</CardDescription>
                <CardTitle className="text-2xl font-semibold">{item.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-[11px] text-muted-foreground">{item.hint}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              <KeyRoundIcon className="size-4 text-muted-foreground" />
              Key pool
              <Badge variant="outline">{status.total} baris</Badge>
              <Badge variant="default" className="gap-1 font-mono text-[10px]">
                aktif di hop: {status.activeLabel ?? "tidak diketahui"}
              </Badge>
            </CardTitle>
            <CardDescription>
              Key dimask unik (awalan + akhiran). Status aktif dibaca dari kredensial TokenHarbor
              yang sedang aktif di hop (<code>credential.active = 1</code>).
            </CardDescription>
          </CardHeader>
          <CardContent className="flex max-h-[50vh] flex-col gap-1 overflow-y-auto">
            {status.keys.map((key, index) => (
              <div
                key={`${key.provider}-${key.masked}-${index}`}
                className="flex items-center justify-between gap-2 rounded-md border-b px-1.5 py-1.5 last:border-b-0 hover:bg-muted/40"
              >
                <span className="flex min-w-0 items-center gap-2">
                  <span className="w-8 shrink-0 text-right font-mono text-[10px] text-muted-foreground">
                    {index + 1}
                  </span>
                  <Badge variant={key.provider === "thk" ? "default" : "secondary"}>
                    {key.provider}
                  </Badge>
                  <span className="truncate font-mono text-xs">{key.masked}</span>
                </span>
                {key.active && <Badge variant="outline">aktif</Badge>}
              </div>
            ))}
            {status.keys.length === 0 && (
              <p className="py-4 text-sm text-muted-foreground">Pool kosong.</p>
            )}
          </CardContent>
        </Card>

        <RotationCard
          rotation={status.rotation}
          activeLabel={status.activeLabel}
          autoRotate={autoRotate}
          onRotated={() => void load(true)}
          onToggleAutoRotate={toggleAutoRotate}
        />

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlertIcon className="size-4 text-destructive" />
              Key diblok guard
            </CardTitle>
            <CardDescription>Key yang diblok guard (long-term bad).</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-1.5">
            {status.guardBad.map((key, index) => (
              <Badge key={`${key}-${index}`} variant="outline" className="font-mono text-[10px]">
                {key}
              </Badge>
            ))}
            {status.guardBad.length === 0 && (
              <p className="text-sm text-muted-foreground">Tidak ada key diblok.</p>
            )}
          </CardContent>
        </Card>

        <p className="font-mono text-[11px] break-all text-muted-foreground">
          {status.poolFile} · {status.guardFile}
        </p>
      </div>
    );

  if (embedded) return content;

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Pool" description="Daftar key akun hop (masked), key aktif, dan guard.">
        <RefreshButton
          loading={loading || refreshing}
          onRefresh={() => {
            setLoading(true);
            void load(true);
          }}
        />
      </PageHeader>
      {content}
    </div>
  );
}
