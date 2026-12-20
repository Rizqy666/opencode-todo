import { ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";

import type { AgentMode } from "@/lib/agent-mode";
import { cn } from "@/lib/utils";

type AgentModeSwitchProps = {
  mode: AgentMode;
  onChange: (next: AgentMode) => void;
  disabled?: boolean;
  className?: string;
  compact?: boolean;
};

const BASE = "flex items-center gap-1 rounded-md font-medium transition-colors disabled:opacity-50";

export function AgentModeSwitch({
  mode,
  onChange,
  disabled,
  className,
  compact = false,
}: AgentModeSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Mode agen"
      className={cn(
        "flex items-center gap-0.5 rounded-full border p-0.5",
        compact ? "text-[10px]" : "text-[11px]",
        mode === "redteam" ? "border-destructive/50 bg-destructive/10" : "bg-muted/30",
        className,
      )}
    >
      <button
        type="button"
        disabled={disabled}
        aria-pressed={mode === "calm"}
        title="Mode kalem: hati-hati, minta izin sebelum aksi berisiko"
        onClick={() => onChange("calm")}
        className={cn(
          BASE,
          compact ? "rounded-full px-1.5 py-0.5" : "px-2 py-1",
          mode === "calm"
            ? "bg-background text-foreground shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <ShieldCheckIcon className="size-3" />
        Kalem
      </button>
      <button
        type="button"
        disabled={disabled}
        aria-pressed={mode === "redteam"}
        title="Mode brutal: agent red team agresif tanpa banyak aturan"
        onClick={() => onChange("redteam")}
        className={cn(
          BASE,
          compact ? "rounded-full px-1.5 py-0.5" : "px-2 py-1",
          mode === "redteam"
            ? "bg-destructive text-white shadow-sm"
            : "text-muted-foreground hover:text-foreground",
        )}
      >
        <ShieldAlertIcon className="size-3" />
        Brutal
      </button>
    </div>
  );
}
