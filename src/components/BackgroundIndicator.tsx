import { useEffect, useState } from "react";
import { ActivityIcon, BotIcon, ListTodoIcon, TerminalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  chatActive,
  getBackgroundProcesses,
  isTauri,
  todoQueueStatus,
  type ProcessSnapshot,
  type QueueSnapshot,
} from "@/lib/invoke";

const EMPTY: ProcessSnapshot = { shells: [], ptys: [] };
const EMPTY_QUEUE: QueueSnapshot = { running: false, paused: false, current: null };

export function BackgroundIndicator() {
  const [snapshot, setSnapshot] = useState<ProcessSnapshot>(EMPTY);
  const [queue, setQueue] = useState<QueueSnapshot>(EMPTY_QUEUE);
  const [activeSessions, setActiveSessions] = useState<string[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;
    let stopped = false;
    const tick = async () => {
      try {
        const [processes, queueState, active] = await Promise.all([
          getBackgroundProcesses().catch(() => EMPTY),
          todoQueueStatus().catch(() => EMPTY_QUEUE),
          chatActive().catch(() => [] as string[]),
        ]);
        if (stopped) return;
        setSnapshot(processes);
        setQueue(queueState);
        setActiveSessions(active);
      } catch {
        // ignore
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 3500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, []);

  const processCount = snapshot.shells.length + snapshot.ptys.length;
  const activeCount = activeSessions.length + (queue.running ? 1 : 0);
  const total = processCount + activeCount;
  if (total === 0) return null;

  return (
    <>
      <Button
        variant="outline"
        size="sm"
        className="h-7 gap-1.5 px-2 text-[11px]"
        onClick={() => setOpen(true)}
        title="Aktivitas berjalan di latar"
      >
        <span className="relative flex size-2">
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
          <span className="relative inline-flex size-2 rounded-full bg-primary" />
        </span>
        <ActivityIcon className="size-3.5" />
        {total} berjalan
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Aktivitas latar</DialogTitle>
            <DialogDescription>
              Proses dan pekerjaan yang sedang berjalan di belakang layar.
            </DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[55vh] flex-col gap-3 overflow-y-auto pr-1">
            {queue.running && (
              <div className="flex items-center gap-2 rounded-lg border px-3 py-2">
                <ListTodoIcon className="size-4 text-primary" />
                <span className="flex-1 text-sm">
                  Antrean tugas {queue.paused ? "dijeda" : "berjalan"}
                </span>
                <Badge variant="secondary">{queue.paused ? "jeda" : "aktif"}</Badge>
              </div>
            )}
            {activeSessions.map((id) => (
              <div key={id} className="flex items-center gap-2 rounded-lg border px-3 py-2">
                <BotIcon className="size-4 text-primary" />
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{id}</span>
                <Badge variant="secondary">sesi aktif</Badge>
              </div>
            ))}
            {snapshot.shells.map((shell) => (
              <div key={shell.id} className="flex flex-col gap-0.5 rounded-lg border px-3 py-2">
                <div className="flex items-center gap-2">
                  <TerminalIcon className="size-4 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {shell.command || "shell"}
                  </span>
                  <Badge variant="secondary">{shell.status}</Badge>
                </div>
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  {shell.cwd} {shell.pid ? `· pid ${shell.pid}` : ""}
                </span>
              </div>
            ))}
            {snapshot.ptys.map((pty) => (
              <div key={pty.id} className="flex flex-col gap-0.5 rounded-lg border px-3 py-2">
                <div className="flex items-center gap-2">
                  <TerminalIcon className="size-4 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {pty.title || pty.command || "PTY"}
                  </span>
                  <Badge variant="secondary">{pty.status}</Badge>
                </div>
                <span className="truncate font-mono text-[11px] text-muted-foreground">
                  {pty.cwd} · pid {pty.pid}
                </span>
              </div>
            ))}
            {total === 0 && (
              <p className="py-4 text-center text-sm text-muted-foreground">
                Tidak ada aktivitas latar.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
