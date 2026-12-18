import { useCallback, useEffect, useState } from "react";
import { KeyRoundIcon, RefreshCwIcon, ShieldAlertIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { getPoolStatus, type PoolStatus } from "@/lib/invoke";

export default function PoolView() {
  const [status, setStatus] = useState<PoolStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    try {
      setStatus(await getPoolStatus());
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

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat pool</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Pool" description="Daftar key akun hop (masked), key aktif, dan guard.">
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
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { label: "Total key", value: status.total },
              { label: "Key thk", value: status.thk },
              { label: "Key lain", value: status.other },
              { label: "Guard bad", value: status.guardBad.length },
            ].map((item) => (
              <Card key={item.label} size="sm">
                <CardHeader>
                  <CardDescription>{item.label}</CardDescription>
                  <CardTitle className="text-2xl font-semibold">{item.value}</CardTitle>
                </CardHeader>
              </Card>
            ))}
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRoundIcon className="size-4 text-muted-foreground" />
                Key pool
                <Badge variant="outline">{status.total} baris</Badge>
              </CardTitle>
              <CardDescription>
                Key selalu dimask. Key aktif = baris <code>thk</code> pertama di pool.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex max-h-[50vh] flex-col gap-1 overflow-y-auto">
              {status.keys.map((key, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-2 border-b py-1.5 last:border-b-0"
                >
                  <span className="flex items-center gap-2">
                    <Badge variant={key.provider === "thk" ? "default" : "secondary"}>
                      {key.provider}
                    </Badge>
                    <span className="font-mono text-xs">{key.masked}</span>
                  </span>
                  {key.active && <Badge variant="outline">aktif</Badge>}
                </div>
              ))}
              {status.keys.length === 0 && (
                <p className="py-4 text-sm text-muted-foreground">Pool kosong.</p>
              )}
            </CardContent>
          </Card>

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
                <Badge key={index} variant="outline" className="font-mono text-[10px]">
                  {key}
                </Badge>
              ))}
              {status.guardBad.length === 0 && (
                <p className="text-sm text-muted-foreground">Tidak ada key diblok.</p>
              )}
            </CardContent>
          </Card>

          <p className="font-mono text-[11px] text-muted-foreground">
            {status.poolFile} · {status.guardFile}
          </p>
        </>
      )}
    </div>
  );
}
