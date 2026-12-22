import { useCallback, useEffect, useRef, useState } from "react";
import { FileTextIcon, PauseIcon, PlayIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { gretongLogs, type GretongLogs } from "@/lib/invoke";

type GretongLogsCardProps = {
  running: boolean;
};

const POLL_MS = 2000;

function formatStamp(value: number | null): string {
  if (!value) return "belum ada log";
  return new Date(value).toLocaleTimeString("id-ID");
}

export function GretongLogsCard({ running }: GretongLogsCardProps) {
  const [logs, setLogs] = useState<GretongLogs | null>(null);
  const [paused, setPaused] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxRef = useRef<HTMLPreElement | null>(null);

  const load = useCallback(async () => {
    try {
      const next = await gretongLogs(240);
      setLogs(next);
      setError(null);
      const box = boxRef.current;
      if (box) box.scrollTop = box.scrollHeight;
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
          Tail <code>~/.gretong/logs/serve.out</code> + diag terbaru, 240 baris terakhir.
          Email/token diredaksi.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-muted-foreground">
            update {formatStamp(logs?.updatedAt ?? null)}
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
        <pre
          ref={boxRef}
          className="max-h-72 overflow-auto rounded-md bg-muted p-2 font-mono text-[11px] leading-relaxed whitespace-pre-wrap"
        >
          {logs?.text || "Belum ada log Gretong."}
        </pre>
      </CardContent>
    </Card>
  );
}
