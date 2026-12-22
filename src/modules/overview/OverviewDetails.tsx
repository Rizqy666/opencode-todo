import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import type { AppInfo } from "@/lib/invoke";
import { formatUsd } from "@/lib/pricing";
import { Card as OverviewCard, formatTokens, MiniStat } from "./OverviewParts";

type OverviewDetailsProps = {
  tokensIn: number;
  tokensOut: number;
  tokensCache: number;
  totalTokens: number;
  totalCost: number;
  info: AppInfo;
  onRevealPath: (kind: string) => void;
};

export function OverviewDetails({
  tokensIn,
  tokensOut,
  tokensCache,
  totalTokens,
  totalCost,
  info,
  onRevealPath,
}: OverviewDetailsProps) {
  const t = useI18n();
  const totalAll = tokensIn + tokensOut + tokensCache;
  return (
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
          <MiniStat label="Hop binary" value={info.paths.hopBin} onReveal={() => onRevealPath("hopBin")} />
          <MiniStat label="Config" value={info.paths.configDir} onReveal={() => onRevealPath("configDir")} />
          <MiniStat label="Data" value={info.paths.dataDir} onReveal={() => onRevealPath("dataDir")} />
          <MiniStat label="DB hop" value={info.paths.hopDb} onReveal={() => onRevealPath("hopDb")} />
          <MiniStat
            label="Service config"
            value={info.paths.serviceFile}
            onReveal={() => onRevealPath("serviceFile")}
          />
          <MiniStat
            label="App data"
            value={info.paths.appDataDir}
            onReveal={() => onRevealPath("appDataDir")}
          />
        </CardContent>
      </OverviewCard>
    </div>
  );
}