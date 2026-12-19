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
  return (
    <Button
      variant="outline"
      size="icon-sm"
      disabled={loading}
      onClick={onRefresh}
      aria-label={label}
      title={label}
      className={cn(className)}
    >
      <RefreshCwIcon className={cn(loading && "animate-spin")} />
    </Button>
  );
}
