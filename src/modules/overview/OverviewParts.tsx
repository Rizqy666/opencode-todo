import { FolderOpenIcon, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { formatUsd } from "@/lib/pricing";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function formatTokens(value: number) {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}k`;
  return String(value);
}

type Tone = "ok" | "warn" | "bad" | "muted";

const TONE_DOT: Record<Tone, string> = {
  ok: "bg-emerald-500",
  warn: "bg-amber-500",
  bad: "bg-destructive",
  muted: "bg-muted-foreground/50",
};

export function StatusTile({
  label,
  value,
  detail,
  tone,
  icon: Icon,
}: {
  label: string;
  value: string;
  detail?: string;
  tone: Tone;
  icon: LucideIcon;
}) {
  return (
    <div className="flex items-start gap-2.5 rounded-lg border bg-background/60 p-3">
      <div className="relative mt-1 flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground">
        <Icon className="size-3.5" />
        <span
          className={cn(
            "absolute -top-0.5 -right-0.5 size-2 rounded-full ring-2 ring-background",
            TONE_DOT[tone],
          )}
        />
      </div>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-[11px] tracking-wide text-muted-foreground uppercase">{label}</span>
        <span className="text-sm font-semibold">{value}</span>
        {detail && <span className="line-clamp-1 text-[11px] text-muted-foreground">{detail}</span>}
      </div>
    </div>
  );
}

export function KpiCard({
  label,
  value,
  detail,
  icon: Icon,
  children,
}: {
  label: string;
  value: string;
  detail?: string;
  icon: LucideIcon;
  children?: React.ReactNode;
}) {
  return (
    <Card size="sm" className="gap-0">
      <CardContent className="flex flex-col gap-2.5 pt-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col gap-0.5">
            <span className="text-xs text-muted-foreground">{label}</span>
            <span className="text-2xl font-semibold tracking-tight">{value}</span>
          </div>
          <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Icon className="size-4" />
          </span>
        </div>
        {children}
        {detail && <p className="text-[11px] text-muted-foreground">{detail}</p>}
      </CardContent>
    </Card>
  );
}

export function SegmentBar({
  segments,
  legend,
}: {
  segments: { label: string; value: number; className: string }[];
  legend?: boolean;
}) {
  const total = segments.reduce((sum, item) => sum + item.value, 0);
  return (
    <div className="flex flex-col gap-2">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-muted">
        {total > 0 &&
          segments
            .filter((item) => item.value > 0)
            .map((item) => (
              <div
                key={item.label}
                className={cn("h-full", item.className)}
                style={{ width: `${(item.value / total) * 100}%` }}
                title={`${item.label}: ${item.value.toLocaleString("id-ID")}`}
              />
            ))}
      </div>
      {legend && (
        <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
          {segments.map((item) => (
            <span key={item.label} className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full", item.className)} />
              {item.label}
              <span className="font-mono text-foreground/80">{formatTokens(item.value)}</span>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

export function DailyBars({
  data,
}: {
  data: { label: string; sessions: number; tokens: number }[];
}) {
  const max = Math.max(1, ...data.map((item) => item.sessions));
  return (
    <div className="flex h-36 items-end gap-2">
      {data.map((item) => (
        <div key={item.label} className="flex min-w-0 flex-1 flex-col items-center gap-1.5">
          <span className="font-mono text-[10px] text-muted-foreground">
            {item.sessions > 0 ? item.sessions : ""}
          </span>
          <div className="flex h-24 w-full items-end rounded-md bg-muted/50">
            <div
              className="w-full rounded-md bg-primary/80 transition-all"
              style={{ height: `${Math.max(4, (item.sessions / max) * 100)}%` }}
              title={`${item.sessions} sesi · ${formatTokens(item.tokens)} token`}
            />
          </div>
          <span className="text-[10px] text-muted-foreground">{item.label}</span>
        </div>
      ))}
    </div>
  );
}

export function WorkspaceRank({
  rows,
}: {
  rows: { path: string; label: string; tokens: number; cost: number; sessions: number }[];
}) {
  const max = Math.max(1, ...rows.map((row) => row.tokens));
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-muted-foreground">Belum ada sesi.</p>;
  }
  return (
    <div className="flex flex-col gap-3">
      {rows.map((row) => (
        <div key={row.path} className="flex flex-col gap-1">
          <div className="flex items-baseline justify-between gap-2 text-sm">
            <span className="flex min-w-0 items-center gap-1.5">
              <span className="truncate font-medium">{row.label}</span>
              <Badge variant="secondary" className="shrink-0 text-[10px]">
                {row.sessions} sesi
              </Badge>
            </span>
            <span className="shrink-0 font-mono text-xs text-muted-foreground">
              {formatTokens(row.tokens)} tok · {formatUsd(row.cost)}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-primary"
              style={{ width: `${Math.max(2, (row.tokens / max) * 100)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MiniStat({
  label,
  value,
  hint,
  onReveal,
}: {
  label: string;
  value: string;
  hint?: string;
  onReveal?: () => void;
}) {
  return (
    <div className="relative flex flex-col gap-0.5 rounded-lg border bg-muted/20 px-3 py-2 pr-9">
      <span className="text-[11px] text-muted-foreground">{label}</span>
      <span className="font-mono text-xs font-medium break-all">{value}</span>
      {hint && <span className="truncate text-[10px] text-muted-foreground">{hint}</span>}
      {onReveal && (
        <button
          type="button"
          onClick={onReveal}
          title="Buka di File Explorer"
          aria-label={`Buka ${label} di File Explorer`}
          className="absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none"
        >
          <FolderOpenIcon className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export function OverviewSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-9 w-52 animate-pulse rounded-md bg-muted" />
      <div className="h-24 w-full animate-pulse rounded-xl bg-muted" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-32 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
        <div className="h-56 animate-pulse rounded-xl bg-muted" />
      </div>
    </div>
  );
}

export { Card, CardContent, CardDescription, CardHeader, CardTitle };
