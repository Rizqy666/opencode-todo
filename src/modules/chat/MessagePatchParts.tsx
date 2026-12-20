import { useState } from "react";
import { BrainIcon, FileCodeIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import type { MessagePart } from "@/lib/invoke";
import { useAppSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import { Markdown } from "./Markdown";
import { diffRows } from "./format";

export function PatchBlock({ part }: { part: MessagePart }) {
  const isWrite = part.name === "write";
  const path = part.text ?? "(unknown file)";
  const shortPath = path.split(/[\\/]/).slice(-3).join("/");
  const removedLines = part.input ? part.input.split("\n").length : 0;
  const addedLines = part.output ? part.output.split("\n").length : 0;
  const settings = useAppSettings();
  const rows = diffRows(part.input ?? "", part.output ?? "");
  return (
    <Trace>
      <TraceCollapsible defaultOpen={settings.codeEditBlocks === "expanded"}>
        <TraceCollapsibleTrigger>
          <TraceLine className="flex-wrap">
            <TraceIcon>
              <FileCodeIcon />
            </TraceIcon>
            <TraceTitle className="font-mono text-xs">
              {isWrite ? "Dibuat" : "Diubah"} {shortPath}
            </TraceTitle>
            {removedLines > 0 && (
              <Badge
                variant="outline"
                className="border-destructive/40 font-mono text-[10px] text-destructive"
              >
                -{removedLines}
              </Badge>
            )}
            {addedLines > 0 && (
              <Badge
                variant="outline"
                className="border-primary/40 font-mono text-[10px] text-primary"
              >
                +{addedLines}
              </Badge>
            )}
            {part.status && <TraceDescription>{part.status}</TraceDescription>}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="w-full">
          <div className="w-full overflow-hidden rounded-md border">
            <div className="grid grid-cols-2 border-b bg-muted/40 text-[10px] font-medium tracking-wide uppercase">
              <div className="px-2.5 py-1 text-destructive">
                {isWrite ? "Tidak ada (file berkas baru)" : "Dihapus"}
              </div>
              <div className="border-l px-2.5 py-1 text-primary">Ditambah</div>
            </div>
            <div className="max-h-64 overflow-auto font-mono text-[11px]">
              <div className="min-w-[480px]">
                {rows.length === 0 && (
                  <div className="p-2 text-muted-foreground">Tidak ada baris.</div>
                )}
                {rows.map((row, index) => (
                  <div key={index} className="grid grid-cols-2">
                    <div
                      className={cn(
                        "min-h-5 border-b border-border/40 px-2.5 py-0.5 whitespace-pre-wrap break-all",
                        row.kind === "removed" || row.kind === "changed"
                          ? "bg-destructive/10 text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      {row.left ?? ""}
                    </div>
                    <div
                      className={cn(
                        "min-h-5 border-b border-l border-border/40 px-2.5 py-0.5 whitespace-pre-wrap break-all",
                        row.kind === "added" || row.kind === "changed"
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground",
                      )}
                    >
                      {row.right ?? ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

export function CompactionBlock({ part }: { part: MessagePart }) {
  const [open, setOpen] = useState(false);
  const status = part.status ?? "running";
  const running = status === "running";
  const failed = status === "failed";
  const reason = part.name === "manual" ? "manual" : part.name === "auto" ? "otomatis" : "";
  const title = running
    ? "Konteks sedang diringkas…"
    : failed
      ? "Pemadatan konteks gagal"
      : "Konteks diringkas";
  return (
    <Trace>
      <TraceCollapsible open={open} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine status={running ? "running" : undefined}>
            <TraceIcon>{running ? <Spinner className="size-3.5" /> : <BrainIcon />}</TraceIcon>
            <TraceTitle>{title}</TraceTitle>
            {reason && <TraceDescription>{reason}</TraceDescription>}
            {failed && part.text && (
              <TraceDescription className="max-w-[42ch] truncate">{part.text}</TraceDescription>
            )}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="w-full">
          <div className="max-h-96 w-full overflow-y-auto pr-1">
            {part.text ? (
              <Markdown text={part.text} className="text-[12.5px] text-muted-foreground" />
            ) : (
              <p className="text-xs text-muted-foreground">
                {running ? "Menunggu ringkasan dari hop…" : "(tanpa ringkasan)"}
              </p>
            )}
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
