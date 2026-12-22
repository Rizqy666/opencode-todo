import { useMemo, useState } from "react";
import { ScrollTextIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { humanSource, humanStatus, humanizeCronMessage } from "./format";

const LOG_SOURCES = [
  { value: "cron", label: "cron.log (semua job)" },
  { value: "night-apply", label: "night-apply.log (OCI)" },
];

function CronLogRow({ line }: { line: string }) {
  const parts = line.split(" | ");
  if (parts.length >= 4) {
    const [time, source, status, ...rest] = parts;
    const bad = /fail|error|gagal/i.test(status);
    const warn = /skip|wait|warn|tunggu/i.test(status) || /rate limited/i.test(rest.join(" "));
    return (
      <div className="flex items-start gap-2 rounded-md px-1.5 py-1 hover:bg-background/60">
        <span className="w-36 shrink-0 font-mono text-[10px] text-muted-foreground">{time}</span>
        <Badge
          variant={bad ? "destructive" : "secondary"}
          className={cn(
            "h-4 shrink-0 justify-center px-1 text-[9px]",
            warn && "border-amber-500/40 text-amber-600 dark:text-amber-400",
          )}
        >
          {humanStatus(status)}
        </Badge>
        <span className="shrink-0 text-[10px] text-muted-foreground">{humanSource(source)}</span>
        <span className="min-w-0 flex-1 break-words text-foreground/90">
          {humanizeCronMessage(rest.join(" | "))}
        </span>
      </div>
    );
  }
  const bracket = line.match(/^\[([^\]]+)\]\s*(.*)$/);
  if (bracket) {
    const [, time, message] = bracket;
    const bad = /gagal|fail|error/i.test(message);
    const warn = /rate limited|tunggu|attempt/i.test(message);
    return (
      <div className="flex items-start gap-2 rounded-md px-1.5 py-1 hover:bg-background/60">
        <span className="w-36 shrink-0 font-mono text-[10px] text-muted-foreground">{time}</span>
        <span
          className={cn(
            "min-w-0 flex-1 break-words",
            bad
              ? "text-destructive"
              : warn
                ? "text-amber-600 dark:text-amber-400"
                : "text-foreground/90",
          )}
        >
          {humanizeCronMessage(message)}
        </span>
      </div>
    );
  }
  return (
    <p className="px-1.5 py-1 font-mono text-[11px] break-words text-muted-foreground">
      {humanizeCronMessage(line)}
    </p>
  );
}

type CronLogPanelProps = {
  logs: string[] | null;
  logSource: string;
  onLogSourceChange: (value: string) => void;
};

export function CronLogPanel({ logs, logSource, onLogSourceChange }: CronLogPanelProps) {
  const [logFilter, setLogFilter] = useState("");
  const visibleLogs = useMemo(() => {
    const needle = logFilter.trim().toLowerCase();
    if (!needle) return logs ?? [];
    return (logs ?? []).filter((line) => line.toLowerCase().includes(needle));
  }, [logs, logFilter]);
  const logStats = useMemo(() => {
    const list = logs ?? [];
    return {
      total: list.length,
      failed: list.filter((line) => /fail|error|gagal/i.test(line)).length,
      warnings: list.filter((line) => /skip|wait|warn|tunggu|rate limited/i.test(line)).length,
    };
  }, [logs]);

  return (
    <Card>
      <CardHeader className="gap-3">
        <CardTitle className="flex flex-wrap items-center gap-2">
          <ScrollTextIcon className="size-4 text-muted-foreground" />
          Log cron
          <Badge variant="secondary">{visibleLogs.length} baris</Badge>
          {logStats.failed > 0 && <Badge variant="destructive">{logStats.failed} gagal</Badge>}
          {logStats.warnings > 0 && (
            <Badge
              variant="outline"
              className="border-amber-500/40 text-amber-600 dark:text-amber-400"
            >
              {logStats.warnings} peringatan
            </Badge>
          )}
        </CardTitle>
        <CardDescription>
          Sumber: <code>~/.oci/cron.log</code> (semua job) dan <code>~/.oci/night-apply.log</code>.
          Baris diterjemahkan ke bahasa sehari-hari; teks asli tetap bisa dicari.
        </CardDescription>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={logFilter}
            onChange={(event) => setLogFilter(event.target.value)}
            placeholder="Cari di log cron…"
            className="h-8 w-full max-w-xs rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring"
          />
          <Select
            value={logSource}
            onValueChange={(next) => typeof next === "string" && onLogSourceChange(next)}
          >
            <SelectTrigger size="sm" className="w-56">
              <SelectValue>
                {LOG_SOURCES.find((item) => item.value === logSource)?.label ?? logSource}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {LOG_SOURCES.map((item) => (
                  <SelectItem key={item.value} value={item.value}>
                    {item.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        {logs === null ? (
          <Skeleton className="h-40" />
        ) : (
          <div className="log-scroll flex max-h-[50vh] min-h-40 flex-col gap-0.5 overflow-auto rounded-lg border bg-muted/20 p-2 font-mono text-[11px] leading-relaxed">
            {visibleLogs.length === 0 && (
              <p className="p-2 text-muted-foreground">
                {logs.length === 0 ? "Log masih kosong." : "Tidak ada baris yang cocok."}
              </p>
            )}
            {visibleLogs.map((line, index) => (
              <CronLogRow key={index} line={line} />
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}