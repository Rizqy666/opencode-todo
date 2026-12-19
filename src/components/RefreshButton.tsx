import { useEffect, useRef, useState } from "react";
import { RefreshCwIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type RefreshButtonProps = {
  loading: boolean;
  onRefresh: () => void;
  className?: string;
  label?: string;
};

export function RefreshButton({
  loading,
  onRefresh,
  className,
  label = "Muat ulang",
}: RefreshButtonProps) {
  const [minSpin, setMinSpin] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    },
    [],
  );

  const busy = loading || minSpin;

  return (
    <Button
      variant="outline"
      size="icon-sm"
      disabled={busy}
      onClick={() => {
        setMinSpin(true);
        if (timerRef.current !== null) window.clearTimeout(timerRef.current);
        timerRef.current = window.setTimeout(() => setMinSpin(false), 650);
        onRefresh();
      }}
      aria-label={label}
      title={label}
      aria-busy={busy}
      className={cn(className)}
    >
      <RefreshCwIcon className={cn(busy && "animate-spin")} />
    </Button>
  );
}
