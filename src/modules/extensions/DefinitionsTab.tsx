import { useState } from "react";
import { BotIcon, SquareTerminalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  toggleAgent,
  toggleCommand,
  type AgentInfo,
  type CommandInfo,
} from "@/lib/invoke";

type DefinitionsTabProps = {
  kind: "agents" | "commands";
  items: (AgentInfo | CommandInfo)[];
  onChanged: () => void;
  onRestart: () => void;
};

export function DefinitionsTab({ kind, items, onChanged, onRestart }: DefinitionsTabProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const isAgents = kind === "agents";
  const Icon = isAgents ? BotIcon : SquareTerminalIcon;

  const onToggle = async (id: string, enabled: boolean) => {
    if (busy) return;
    setBusy(id);
    try {
      if (isAgents) await toggleAgent(id, enabled);
      else await toggleCommand(id, enabled);
      onChanged();
      onRestart();
    } catch (err: unknown) {
      toast.add({
        title: `Gagal ${enabled ? "mengaktifkan" : "menonaktifkan"} ${isAgents ? "agent" : "command"}`,
        description: String(err),
        type: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {items.map((item) => {
        const mode = isAgents ? (item as AgentInfo).mode : null;
        return (
          <div
            key={item.id}
            className="flex items-center justify-between gap-3 rounded-lg border bg-card p-2.5"
          >
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="flex items-center gap-2 text-sm font-medium">
                <Icon className="size-3.5 shrink-0 text-muted-foreground" />
                <span className="truncate">{item.name}</span>
                <Badge variant={item.enabled ? "default" : "secondary"}>
                  {item.enabled ? "enabled" : "disabled"}
                </Badge>
                {mode && <Badge variant="outline">{mode}</Badge>}
              </span>
              <span className="truncate font-mono text-[11px] text-muted-foreground">
                {item.id}
              </span>
              {item.description && (
                <span className="line-clamp-2 text-xs text-muted-foreground">
                  {item.description}
                </span>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy === item.id}
              onClick={() => void onToggle(item.id, !item.enabled)}
            >
              {busy === item.id && <Spinner data-icon="inline-start" />}
              {item.enabled ? "Nonaktifkan" : "Aktifkan"}
            </Button>
          </div>
        );
      })}
      {items.length === 0 && (
        <p className="py-4 text-center text-sm text-muted-foreground">
          Belum ada {isAgents ? "agent" : "command"} markdown di folder config.
        </p>
      )}
      <p className="text-[11px] text-muted-foreground">
        File .md dipindah ke folder nonaktif milik app (tidak dihapus). Perubahan terbaca setelah
        layanan hop restart.
      </p>
    </div>
  );
}
