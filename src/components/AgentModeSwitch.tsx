import { ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";

import type { AgentMode } from "@/lib/agent-mode";
import { cn } from "@/lib/utils";

type AgentModeSwitchProps = {
  mode: AgentMode;
  onChange: (next: AgentMode) => void;
  disabled?: boolean;
  className?: string;
};

const BASE =
  "flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium transition-colors disabled:opacity-50";

export function AgentModeSwitch({ mode, onChange, disabled, className }: AgentModeSwitchProps) {
  return (
    <div
      role="group"
      aria-label="Mode agen"
      className={cn(
        "flex items-center gap-0.5 rounded-lg border p-0.5",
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
