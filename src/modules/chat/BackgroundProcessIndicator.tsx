import { TerminalIcon } from "lucide-react";

import { Button } from "@/components/ui/button";

type BackgroundProcessIndicatorProps = {
  count: number;
  onOpen: () => void;
};

export function BackgroundProcessIndicator({ count, onOpen }: BackgroundProcessIndicatorProps) {
  if (count <= 0) return null;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onOpen}
      className="h-7 gap-1.5 rounded-full border-amber-500/40 bg-amber-500/10 px-2 text-[11px] text-amber-500 hover:bg-amber-500/20 hover:text-amber-400"
      title={`${count} proses latar sedang berjalan — klik untuk lihat detail`}
      aria-label={`${count} proses latar berjalan`}
    >
      <span className="relative flex size-2 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-70" />
        <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
      </span>
      <TerminalIcon className="size-3.5 shrink-0" />
      <span className="font-mono">{count}</span>
      <span className="hidden sm:inline">latar</span>
    </Button>
  );
}
