import { useCallback, useEffect, useState } from "react";
import { FileTextIcon, PauseIcon, PlayIcon } from "lucide-react";

import { ReadableLogList } from "@/components/ReadableLogList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { gretongLogs, type GretongLogs } from "@/lib/invoke";
import { formatLogStamp } from "./format";

type GretongLogsCardProps = {
  running: boolean;
};

const POLL_MS = 2000;

export function GretongLogsCard({ running }: GretongLogsCardProps) {
  const [logs, setLogs] = useState<GretongLogs | null>(null);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await gretongLogs(240);
      setLogs(next);
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    }
  }, []);

  useEffect(() => {
    if (paused) return;
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), POLL_MS);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load, paused]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <FileTextIcon className="size-4 text-muted-foreground" />
          Log realtime
          <Badge variant={running && !paused ? "default" : "secondary"}>
            {paused ? "jeda" : running ? "live 2 dtk" : "layanan berhenti"}
          </Badge>
        </CardTitle>
        <CardDescription>
          Tail <code>~/.gretong/logs/model-calls.log</code> + <code>serve.out</code> + diag
          terbaru, 240 baris terakhir. Email/token diredaksi.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            update {formatLogStamp(logs?.updatedAt ?? null)}
          </span>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setPaused((value) => !value);
              if (paused) void load();
            }}
          >
            {paused ? <PlayIcon data-icon="inline-start" /> : <PauseIcon data-icon="inline-start" />}
            {paused ? "Lanjut" : "Jeda"}
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        <ReadableLogList
          lines={(logs?.text || "").split(/\r?\n/).filter(Boolean)}
          emptyText="Belum ada log Gretong."
          maxHeightClass="max-h-72"
          showRaw={false}
        />
      </CardContent>
    </Card>
  );
}
