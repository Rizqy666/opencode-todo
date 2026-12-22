import { useCallback, useEffect, useState } from "react";
import { RefreshCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { chatModelStats, type ModelStat } from "@/lib/invoke";
import { estimateCost, formatUsd } from "@/lib/pricing";
import { cn } from "@/lib/utils";

function compact(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

export function ModelStatsCard() {
  const [stats, setStats] = useState<ModelStat[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setStats(await chatModelStats());
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <span>Statistik model &amp; estimasi biaya</span>
          <Button variant="outline" size="sm" disabled={loading} onClick={() => void load()}>
            <RefreshCwIcon data-icon="inline-start" className={cn(loading && "animate-spin")} />
            Muat ulang
          </Button>
        </CardTitle>
        <CardDescription>
          Pemakaian token, biaya, dan sesi per model dari database hop (read-only).
        </CardDescription>
      </CardHeader>
      <CardContent>
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!stats && !error && <Skeleton className="h-24" />}
        {stats && stats.length === 0 && (
          <p className="py-4 text-center text-sm text-muted-foreground">Belum ada data sesi.</p>
        )}
        {stats && stats.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-muted-foreground">
                <tr className="border-b">
                  <th className="py-1.5 pr-2 font-medium">Model</th>
                  <th className="py-1.5 pr-2 text-right font-medium">Sesi</th>
                  <th className="hidden py-1.5 pr-2 text-right font-medium sm:table-cell">Token in</th>
                  <th className="hidden py-1.5 pr-2 text-right font-medium sm:table-cell">Token out</th>
                  <th className="hidden py-1.5 pr-2 text-right font-medium sm:table-cell">Cache</th>
                  <th className="py-1.5 text-right font-medium">Biaya</th>
                </tr>
              </thead>
              <tbody>
                {stats.map((row) => {
                  const cost = estimateCost(row.model, {
                    input: row.tokensInput,
                    output: row.tokensOutput,
                    cacheRead: row.tokensCacheRead,
                  });
                  return (
                  <tr key={row.model} className="border-b border-border/50 last:border-0">
                    <td className="max-w-40 truncate py-1.5 pr-2 font-mono sm:max-w-64" title={row.model}>
                      {row.model || "—"}
                    </td>
                    <td className="py-1.5 pr-2 text-right">{row.sessions}</td>
                    <td className="hidden py-1.5 pr-2 text-right font-mono sm:table-cell">
                      {compact(row.tokensInput)}
                    </td>
                    <td className="hidden py-1.5 pr-2 text-right font-mono sm:table-cell">
                      {compact(row.tokensOutput)}
                    </td>
                    <td className="hidden py-1.5 pr-2 text-right font-mono sm:table-cell">
                      {compact(row.tokensCacheRead)}
                    </td>
                    <td className="py-1.5 text-right font-mono" title={cost.known ? `${cost.model} · ${cost.peak ? "peak" : "off-peak"}` : "model belum ada di tabel harga"}>
                      {cost.known ? formatUsd(cost.total) : "-"}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
