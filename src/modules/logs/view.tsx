import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownToLineIcon, ClipboardIcon, DownloadIcon, ScrollTextIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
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
import { pickSavePath } from "@/lib/dialog";
import { logsExport, logsTail } from "@/lib/invoke";
import { toast } from "@/components/ui/toast";
import { parseLine } from "./parse";

type LogSource = "hop" | "farm" | "app";
type LevelFilter = "all" | "error" | "warn" | "info" | "debug";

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

const SOURCE_LABELS: Record<LogSource, string> = {
  hop: "Hop (opencode.log)",
  farm: "Farm runner",
  app: "Aplikasi",
};

function levelTone(level: string) {
  if (["ERROR", "FATAL"].includes(level)) return "destructive" as const;
  if (["WARN", "WARNING"].includes(level)) return "outline" as const;
  return "secondary" as const;
}

export default function LogsView() {
  const t = useI18n();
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

  const copyLogs = async () => {
    try {
      await navigator.clipboard.writeText(visible.map((line) => line.raw).join("\n"));
      toast.add({
        title: "Log disalin",
        description: `${visible.length} baris (${SOURCE_LABELS[source]}).`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menyalin log", description: String(err), type: "error" });
    }
  };

  const exportLogs = async () => {
    const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-");
    const path = await pickSavePath("Ekspor log", `opencode-todo-${source}-${stamp}.log`);
    if (!path) return;
    try {
      const saved = await logsExport(path, visible.map((line) => line.raw).join("\n"));
      toast.add({
        title: "Log diekspor",
        description: `${visible.length} baris → ${saved}`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal mengekspor log", description: String(err), type: "error" });
    }
  };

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
      <PageHeader title={t("logs.title")} description={t("logs.desc")}>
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
        <Button variant="outline" size="sm" onClick={() => void copyLogs()}>
          <ClipboardIcon data-icon="inline-start" />
          Salin
        </Button>
        <Button variant="outline" size="sm" onClick={() => void exportLogs()}>
          <DownloadIcon data-icon="inline-start" />
          Ekspor
        </Button>
        <RefreshButton loading={refreshing} onRefresh={() => void load(true)} />
      </PageHeader>

      <Card>
        <CardHeader className="gap-3">
          <CardTitle className="flex flex-wrap items-center gap-2">
            <ScrollTextIcon className="size-4 text-muted-foreground" />
            {SOURCE_LABELS[source]}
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
              className="log-scroll flex max-h-[65vh] min-h-48 flex-col gap-0.5 overflow-auto rounded-lg border bg-muted/20 p-2 font-mono text-[11px] leading-relaxed"
            >
              {visible.length === 0 && <p className="p-2 text-muted-foreground">(kosong)</p>}
              {visible.map((line, index) => (
                <div
                  key={index}
                  className="log-row flex items-start gap-2 rounded-md px-1.5 py-1 hover:bg-background/60"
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
