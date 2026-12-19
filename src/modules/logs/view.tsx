import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLineIcon, ScrollTextIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { logsTail } from "@/lib/invoke";

type LogSource = "hop" | "farm" | "app";
type LevelFilter = "all" | "error" | "warn" | "info" | "debug";

type ParsedLine = {
  time: string;
  level: string;
  message: string;
  details: string;
  raw: string;
};

const SOURCES: { value: LogSource; label: string }[] = [
  { value: "hop", label: "Hop (opencode.log)" },
  { value: "farm", label: "Farm runner" },
  { value: "app", label: "Aplikasi" },
];

const LEVELS: { value: LevelFilter; label: string }[] = [
  { value: "all", label: "Semua" },
  { value: "error", label: "Error" },
  { value: "warn", label: "Warn" },
  { value: "info", label: "Info" },
  { value: "debug", label: "Debug" },
];

function parseLine(raw: string): ParsedLine {
  let time = "";
  let level = "";
  let message: string;
  let rest = raw;
  const tsMatch = raw.match(/(?:timestamp=|\[)(\d{4}-\d{2}-\d{2}T[\d:.]+Z)/);
  if (tsMatch) {
    const stamp = new Date(tsMatch[1]);
    time = Number.isNaN(stamp.getTime())
      ? tsMatch[1].slice(11, 19)
      : stamp.toLocaleTimeString("id-ID", { hour12: false });
    rest = raw.replace(tsMatch[0], "").replace(/^[\s\]]+/, "");
  }
  const levelMatch = rest.match(/\blevel=(\w+)/i);
  if (levelMatch) {
    level = levelMatch[1].toUpperCase();
    rest = rest.replace(levelMatch[0], "").trim();
  } else {
    const fallback = rest.match(/\b(ERROR|WARN|WARNING|INFO|DEBUG|FATAL|TRACE)\b/i);
    if (fallback) level = fallback[1].toUpperCase();
  }
  const msgMatch = rest.match(/message="([^"]*)"/) ?? rest.match(/message=(\S+)/);
  if (msgMatch) {
    message = msgMatch[1];
    rest = rest.replace(msgMatch[0], "").trim();
  } else {
    message = rest;
    rest = "";
  }
  const details = rest
    .replace(/\s+/g, " ")
    .replace(/=(?=\S)/g, ": ")
    .trim();
  return { time, level, message: message || raw, details, raw };
}

function levelTone(level: string) {
  if (["ERROR", "FATAL"].includes(level)) return "destructive" as const;
  if (["WARN", "WARNING"].includes(level)) return "outline" as const;
  return "secondary" as const;
}

export default function LogsView() {
  const [source, setSource] = useState<LogSource>("hop");
  const [lines, setLines] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("");
  const [levelFilter, setLevelFilter] = useState<LevelFilter>("all");
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [follow, setFollow] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  const load = useCallback(
    async (manual = false) => {
      if (manual) {
        setRefreshing(true);
        setLines(null);
      }
      try {
        setLines(await logsTail(source, 300));
        setError(null);
      } catch (err: unknown) {
        setError(String(err));
      } finally {
        setRefreshing(false);
      }
    },
    [source],
  );

  useEffect(() => {
    const initial = window.setTimeout(() => {
      setLines(null);
      setFollow(true);
      void load();
    }, 0);
    if (!autoRefresh) return () => window.clearTimeout(initial);
    const timer = window.setInterval(() => void load(), 4000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load, autoRefresh]);

  const parsed = useMemo(() => (lines ?? []).map(parseLine), [lines]);
  const visible = useMemo(() => {
    const needle = filter.trim().toLowerCase();
    return parsed.filter((line) => {
      if (levelFilter !== "all") {
        const level = line.level.toLowerCase();
        if (levelFilter === "warn" ? !["warn", "warning"].includes(level) : level !== levelFilter) {
          return false;
        }
      }
      if (needle !== "" && !line.raw.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [parsed, filter, levelFilter]);

  useEffect(() => {
    if (!follow) return;
    const node = scrollRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [visible, follow]);

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat log</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Log"
        description="Tail log hop, farm runner, dan aplikasi (secret dimask)."
      >
        <Select
          value={source}
          onValueChange={(next) => typeof next === "string" && setSource(next as LogSource)}
        >
          <SelectTrigger size="sm" className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {SOURCES.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {item.label}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Button
          variant={autoRefresh ? "default" : "outline"}
          size="sm"
          onClick={() => setAutoRefresh((prev) => !prev)}
        >
          {autoRefresh ? "Auto: aktif" : "Auto: mati"}
        </Button>
        <RefreshButton loading={refreshing} onRefresh={() => void load(true)} />
      </PageHeader>

      <Card>
        <CardHeader className="gap-3">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <ScrollTextIcon className="size-4 text-muted-foreground" />
            {SOURCES.find((item) => item.value === source)?.label}
            <Badge variant="secondary">{visible.length} baris</Badge>
            {!follow && (
              <Button
                variant="outline"
                size="sm"
                className="ml-auto"
                onClick={() => {
                  setFollow(true);
                  const node = scrollRef.current;
                  if (node) node.scrollTop = node.scrollHeight;
                }}
              >
                <ArrowDownToLineIcon data-icon="inline-start" />
                Ikuti line terbaru
              </Button>
            )}
          </CardTitle>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              placeholder="Filter teks…"
              className="h-8 w-full max-w-xs rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring"
            />
            <div className="flex flex-wrap gap-1">
              {LEVELS.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setLevelFilter(item.value)}
                  className={cn(
                    "rounded-md border px-2 py-1 text-[11px] transition-colors",
                    levelFilter === item.value
                      ? "border-primary/40 bg-primary/15 text-foreground"
                      : "border-border text-muted-foreground hover:bg-muted",
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {lines === null ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-11/12" />
              <Skeleton className="h-6 w-4/5" />
              <Skeleton className="h-6 w-3/5" />
              <Skeleton className="h-6 w-2/3" />
            </div>
          ) : (
            <div
              ref={scrollRef}
              onScroll={(event) => {
                const node = event.currentTarget;
                const atBottom = node.scrollHeight - node.scrollTop - node.clientHeight < 48;
                if (!atBottom && follow) setFollow(false);
              }}
              className="flex max-h-[65vh] min-h-48 flex-col gap-0.5 overflow-auto rounded-lg border bg-muted/20 p-2 font-mono text-[11px] leading-relaxed"
            >
              {visible.length === 0 && <p className="p-2 text-muted-foreground">(kosong)</p>}
              {visible.map((line, index) => (
                <div
                  key={index}
                  className="flex items-start gap-2 rounded-md px-1.5 py-1 hover:bg-background/60"
                >
                  <span className="w-14 shrink-0 text-right text-[10px] text-muted-foreground">
                    {line.time || "—"}
                  </span>
                  <Badge
                    variant={levelTone(line.level)}
                    className={cn(
                      "h-4 shrink-0 justify-center px-1 text-[9px] leading-none",
                      ["WARN", "WARNING"].includes(line.level) &&
                        "border-amber-500/40 text-amber-600 dark:text-amber-400",
                    )}
                  >
                    {(line.level || "LOG").slice(0, 5)}
                  </Badge>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className="break-words text-foreground/90">{line.message}</span>
                    {line.details && (
                      <span className="break-all text-[10px] text-muted-foreground">
                        {line.details}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
