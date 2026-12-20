import { ArrowDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { backgroundTotal, type BackgroundBreakdown } from "./backgroundTools";

type BackgroundProcessIndicatorProps = {
  breakdown: BackgroundBreakdown;
  onOpen: () => void;
};

export function BackgroundProcessIndicator({ breakdown, onOpen }: BackgroundProcessIndicatorProps) {
  const total = backgroundTotal(breakdown);
  if (total <= 0) return null;
  const parts: string[] = [];
  if (breakdown.scripts > 0) parts.push(`${breakdown.scripts} script`);
  if (breakdown.shells > 0) parts.push(`${breakdown.shells} shell`);
  if (breakdown.sessions > 0) parts.push(`${breakdown.sessions} sesi`);
  const label = parts.join(" · ");
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      onClick={onOpen}
      className="h-7 max-w-52 gap-1.5 rounded-full border-amber-500/40 bg-amber-500/10 px-2 text-[11px] text-amber-500 hover:bg-amber-500/20 hover:text-amber-400"
      title={`${total} proses latar berjalan (${label}) — klik untuk lihat detail`}
      aria-label={`${total} proses latar berjalan: ${label}`}
    >
      <span className="relative flex size-2 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-500 opacity-70" />
        <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
      </span>
      <ArrowDownIcon className="size-3.5 shrink-0" />
      <span className="truncate font-mono">{label}</span>
    </Button>
  );
}
