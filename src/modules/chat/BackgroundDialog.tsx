import { ActivityIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import type { ChatSession } from "@/lib/invoke";

type BackgroundDialogProps = {
  open: boolean;
  sessions: ChatSession[];
  tools: string[];
  onClose: () => void;
};

export function BackgroundDialog({ open, sessions, tools, onClose }: BackgroundDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Proses background</DialogTitle>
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
          {sessions.length === 0 && tools.length === 0 && (
            <p className="text-sm text-muted-foreground">Tidak ada proses yang berjalan.</p>
          )}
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
