import { XIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { InboxItem } from "@/lib/invoke";

type QueueDialogProps = {
  open: boolean;
  items: InboxItem[];
  onCancel: (inboxId: string) => void;
  onClose: () => void;
};

export function QueueDialog({ open, items, onCancel, onClose }: QueueDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Queue pesan</DialogTitle>
          <DialogDescription>
            Pesan yang menunggu giliran; hop mengirimnya setelah pekerjaan saat ini selesai.
          </DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>Queue kosong</EmptyTitle>
              <EmptyDescription>
                Kirim pesan saat hop sedang bekerja untuk menambah queue.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 rounded-lg border bg-card p-2.5"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="text-sm break-words">{item.text || "(lampiran)"}</span>
                  <Badge variant="secondary" className="w-fit text-[10px] uppercase">
                    {item.delivery}
                  </Badge>
                </div>
                <Button
                  variant="ghost"
                  size="icon-xs"
                  onClick={() => onCancel(item.id)}
                  aria-label="Batalkan"
                >
                  <XIcon />
                </Button>
              </div>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
