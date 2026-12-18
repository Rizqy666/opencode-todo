import { useState } from "react";
import { ArrowDownIcon, ArrowUpIcon, MoreHorizontalIcon, SendIcon, XIcon } from "lucide-react";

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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import { cn } from "@/lib/utils";
import type { InboxItem } from "@/lib/invoke";

type QueueDialogProps = {
  open: boolean;
  items: InboxItem[];
  onCancel: (inboxId: string) => void;
  onSendNow: (inboxId: string) => void;
  onMove: (index: number, delta: number) => void;
  onClose: () => void;
};

export function QueueDialog({
  open,
  items,
  onCancel,
  onSendNow,
  onMove,
  onClose,
}: QueueDialogProps) {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Antrean pesan</DialogTitle>
          <DialogDescription>
            Pesan yang menunggu giliran; hop mengirimkannya setelah pekerjaan saat ini selesai.
          </DialogDescription>
        </DialogHeader>
        {items.length === 0 ? (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>Antrean kosong</EmptyTitle>
              <EmptyDescription>
                Kirim pesan saat hop sedang bekerja untuk menambah antrean.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className="flex max-h-[55vh] flex-col gap-2 overflow-y-auto">
            {items.map((item, index) => {
              const expanded = expandedId === item.id;
              return (
                <div
                  key={item.id}
                  className="flex items-start gap-2 rounded-lg border bg-card p-2.5"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(expanded ? null : item.id)}
                    className="flex min-w-0 flex-1 flex-col gap-1 text-left"
                  >
                    <span
                      className={cn(
                        "text-sm break-words",
                        expanded ? "whitespace-pre-wrap" : "line-clamp-2",
                      )}
                    >
                      {item.text || "(lampiran)"}
                    </span>
                    <span className="flex items-center gap-2">
                      <Badge variant="secondary" className="w-fit text-[10px] uppercase">
                        {item.delivery}
                      </Badge>
                      <span className="text-[10px] text-muted-foreground">
                        {expanded ? "Klik untuk ringkas" : "Klik untuk lihat lengkap"}
                      </span>
                    </span>
                  </button>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={<Button variant="ghost" size="icon-xs" aria-label="Menu queue" />}
                    >
                      <MoreHorizontalIcon />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuItem onClick={() => onSendNow(item.id)}>
                          <SendIcon />
                          Kirim sekarang
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={index === 0} onClick={() => onMove(index, -1)}>
                          <ArrowUpIcon />
                          Naikkan
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          disabled={index === items.length - 1}
                          onClick={() => onMove(index, 1)}
                        >
                          <ArrowDownIcon />
                          Turunkan
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={() => onCancel(item.id)}
                        >
                          <XIcon />
                          Batalkan
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              );
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
