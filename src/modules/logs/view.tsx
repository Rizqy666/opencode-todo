import { useCallback, useEffect, useState } from "react";
import { RefreshCwIcon, ScrollTextIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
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
import { Spinner } from "@/components/ui/spinner";
import { logsTail } from "@/lib/invoke";

type LogSource = "hop" | "farm" | "app";

const SOURCES: { value: LogSource; label: string }[] = [
  { value: "hop", label: "Hop (opencode.log)" },
  { value: "farm", label: "Farm runner" },
  { value: "app", label: "Aplikasi" },
];

export default function LogsView() {
  const [source, setSource] = useState<LogSource>("hop");
  const [lines, setLines] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState("");
  const [autoRefresh, setAutoRefresh] = useState(true);

  const load = useCallback(
    async (quiet = false) => {
      if (quiet) setRefreshing(true);
      try {
        setLines(await logsTail(source, 200));
        setError(null);
      } catch (err: unknown) {
        setError(String(err));
      } finally {
        if (quiet) setRefreshing(false);
      }
    },
    [source],
  );

  useEffect(() => {
    const initial = window.setTimeout(() => {
      setLines(null);
      void load();
    }, 0);
    if (!autoRefresh) return () => window.clearTimeout(initial);
    const timer = window.setInterval(() => void load(true), 4000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load, autoRefresh]);

  const visible = (lines ?? []).filter((line) =>
    filter.trim() === "" ? true : line.toLowerCase().includes(filter.trim().toLowerCase()),
  );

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
        <Button variant="outline" size="sm" disabled={refreshing} onClick={() => void load(true)}>
          {refreshing ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RefreshCwIcon data-icon="inline-start" />
          )}
          Muat ulang
        </Button>
      </PageHeader>

      <Card>
        <CardHeader className="gap-2">
          <CardTitle className="flex items-center gap-2">
            <ScrollTextIcon className="size-4 text-muted-foreground" />
            {SOURCES.find((item) => item.value === source)?.label}
            <Badge variant="secondary">{visible.length} baris</Badge>
          </CardTitle>
          <input
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            placeholder="Filter teks…"
            className="h-8 w-full max-w-sm rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring"
          />
        </CardHeader>
        <CardContent>
          {lines === null ? (
            <div className="flex flex-col gap-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/6" />
              <Skeleton className="h-4 w-3/6" />
            </div>
          ) : (
            <pre className="max-h-[65vh] overflow-auto rounded-lg border bg-muted/30 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
              {visible.join("\n") || "(kosong)"}
            </pre>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
