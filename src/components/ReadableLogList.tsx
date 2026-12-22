import type { RefObject, UIEventHandler } from "react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { explainLine, type LogTone } from "@/lib/logText";

const TONE_LABEL: Record<LogTone, string> = {
  error: "Kesalahan",
  warn: "Peringatan",
  ok: "Berhasil",
  info: "Info",
  muted: "Catatan",
};

const TONE_CLASS: Record<LogTone, string> = {
  error: "border-destructive/50 text-destructive",
  warn: "border-amber-500/40 text-amber-600 dark:text-amber-400",
  ok: "border-emerald-500/40 text-emerald-600 dark:text-emerald-400",
  info: "border-sky-500/40 text-sky-600 dark:text-sky-400",
  muted: "text-muted-foreground",
};

type ReadableLogListProps = {
  lines: string[];
  emptyText?: string;
  maxHeightClass?: string;
  showRaw?: boolean;
  scrollRef?: RefObject<HTMLDivElement | null>;
  onScroll?: UIEventHandler<HTMLDivElement>;
};

export function ReadableLogList({
  lines,
  emptyText = "(kosong)",
  maxHeightClass = "max-h-[60vh]",
  showRaw = true,
  scrollRef,
  onScroll,
}: ReadableLogListProps) {
  if (lines.length === 0) {
    return <p className="p-2 text-sm text-muted-foreground">{emptyText}</p>;
  }
  return (
    <div
      ref={scrollRef}
      onScroll={onScroll}
      className={cn(
        "log-scroll flex min-h-40 flex-col gap-1 overflow-auto rounded-lg border bg-muted/20 p-2 text-xs",
        maxHeightClass,
      )}
    >
      {lines.map((raw, index) => {
        const item = explainLine(raw);
        const badgeVariant =
          item.tone === "error" ? "destructive" : item.tone === "muted" ? "secondary" : "outline";
        return (
          <div
            key={`${index}-${raw.slice(0, 24)}`}
            className="flex items-start gap-2 rounded-md px-1.5 py-1 hover:bg-background/60"
          >
            <span className="w-14 shrink-0 pt-0.5 text-right font-mono text-[10px] text-muted-foreground">
              {item.time || "—"}
            </span>
            <Badge
              variant={badgeVariant}
              className={cn("h-4 shrink-0 justify-center px-1 text-[9px] leading-none", TONE_CLASS[item.tone])}
            >
              {TONE_LABEL[item.tone]}
            </Badge>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="break-words text-foreground/90">{item.title}</span>
              {item.hint && (
                <span className="break-words text-[11px] text-muted-foreground">{item.hint}</span>
              )}
              {showRaw && item.raw !== item.title && (
                <span className="break-all font-mono text-[10px] text-muted-foreground/70">
                  {item.raw}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}