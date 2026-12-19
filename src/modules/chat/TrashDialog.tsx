import { RotateCcwIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";
import type { ChatSession } from "@/lib/invoke";
import { formatSessionTime } from "./format";

type TrashDialogProps = {
  open: boolean;
  items: ChatSession[];
  loading: boolean;
  onClose: () => void;
  onRestore: (session: ChatSession) => void;
  onPurge: (session: ChatSession) => void;
};

export function TrashDialog({
  open,
  items,
  loading,
  onClose,
  onRestore,
  onPurge,
}: TrashDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Sampah chat</DialogTitle>
          <DialogDescription>
            Sesi yang dihapus disimpan di sini dan bisa dipulihkan. Hapus permanen baru menghapus
            dari hop.
          </DialogDescription>
        </DialogHeader>
        {loading ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : items.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">Sampah kosong.</p>
        ) : (
          <ScrollArea className="max-h-[50vh]">
            <div className="flex flex-col gap-1 pr-2">
              {items.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center gap-2 rounded-lg border px-3 py-2"
                >
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium">{session.title}</span>
                    <span className="truncate font-mono text-[11px] text-muted-foreground">
                      {session.directory ?? "tanpa folder"} · {formatSessionTime(session.updatedAt)}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => onRestore(session)}
                  >
                    <RotateCcwIcon data-icon="inline-start" />
                    Pulihkan
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="shrink-0 text-destructive"
                    aria-label="Hapus permanen"
                    title="Hapus permanen"
                    onClick={() => onPurge(session)}
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
}
