import { useEffect, useState } from "react";
import { ActivityIcon, TerminalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { getBackgroundProcesses, type ChatSession, type ProcessSnapshot } from "@/lib/invoke";

type BackgroundDialogProps = {
  open: boolean;
  sessions: ChatSession[];
  tools: string[];
  onClose: () => void;
};

export function BackgroundDialog({ open, sessions, tools, onClose }: BackgroundDialogProps) {
  const [processes, setProcesses] = useState<ProcessSnapshot>({ shells: [], ptys: [] });

  useEffect(() => {
    if (!open) return undefined;
    let stopped = false;
    const load = () => {
      getBackgroundProcesses()
        .then((value) => {
          if (!stopped) setProcesses(value);
        })
        .catch(() => {});
    };
    const initial = window.setTimeout(load, 0);
    const timer = window.setInterval(load, 2500);
    return () => {
      stopped = true;
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [open]);

  const hasProcesses = processes.shells.length > 0 || processes.ptys.length > 0;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Proses latar</DialogTitle>
          <DialogDescription>Yang sedang berjalan di hop saat ini.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {tools.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {tools.map((tool, index) => (
                <Badge
                  key={`${tool}-${index}`}
                  variant="outline"
                  className="gap-1.5 font-mono text-[11px]"
                >
                  <span className="relative flex size-1.5">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
                    <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
                  </span>
                  {tool}
                </Badge>
              ))}
            </div>
          )}
          {sessions.length === 0 && tools.length === 0 && !hasProcesses && (
            <p className="text-sm text-muted-foreground">Tidak ada proses yang berjalan.</p>
          )}
          {processes.shells.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Shell / skrip
              </span>
              {processes.shells.map((shell) => (
                <div
                  key={shell.id}
                  className="flex flex-col gap-0.5 rounded-lg border bg-card p-2.5"
                >
                  <span className="flex items-center gap-2 text-sm font-medium">
                    <span className="relative flex size-2">
                      <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
                      <span className="relative inline-flex size-2 rounded-full bg-primary" />
                    </span>
                    <span className="min-w-0 flex-1 truncate font-mono text-xs">
                      {shell.command}
                    </span>
                    {shell.pid !== null && (
                      <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                        pid {shell.pid}
                      </span>
                    )}
                  </span>
                  <span className="truncate font-mono text-[10px] text-muted-foreground">
                    {shell.cwd}
                  </span>
                </div>
              ))}
            </div>
          )}

          {processes.ptys.length > 0 && (
            <div className="flex flex-col gap-1">
              <span className="text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                Terminal
              </span>
              {processes.ptys.map((pty) => (
                <div
                  key={pty.id}
                  className="flex items-center gap-2 rounded-lg border bg-card p-2.5"
                >
                  <TerminalIcon className="size-3.5 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm">{pty.title}</span>
                  <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                    pid {pty.pid}
                  </span>
                </div>
              ))}
            </div>
          )}

          {hasProcesses && <div className="h-px bg-border" />}

          {sessions.map((session) => (
            <div
              key={session.id}
              className="flex items-center gap-2 rounded-lg border bg-card p-2.5"
            >
              <Spinner className="size-3.5 text-primary" />
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="truncate text-sm font-medium">{session.title}</span>
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  {session.model ?? "—"}
                </span>
              </div>
              <ActivityIcon className="size-3.5 text-muted-foreground" />
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
