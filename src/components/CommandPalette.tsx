import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";

export type PaletteAction = {
  id: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  run: () => void;
};

type CommandPaletteProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  actions: PaletteAction[];
  searchSessions?: (query: string) => Promise<PaletteAction[]>;
};

export function CommandPalette({
  open,
  onOpenChange,
  actions,
  searchSessions,
}: CommandPaletteProps) {
  const [query, setQuery] = useState("");
  const [sessionActions, setSessionActions] = useState<PaletteAction[]>([]);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setQuery(""), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const filtered = actions.filter((action) =>
    `${action.label} ${action.hint ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    if (!searchSessions) return undefined;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      const reset = window.setTimeout(() => setSessionActions([]), 0);
      return () => window.clearTimeout(reset);
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      setSearching(true);
      searchSessions(trimmed)
        .then((results) => {
          if (!cancelled) setSessionActions(results);
        })
        .catch(() => {
          if (!cancelled) setSessionActions([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 250);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query, searchSessions]);

  const run = (action: PaletteAction) => {
    onOpenChange(false);
    action.run();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-24 translate-y-0 sm:max-w-lg" showCloseButton={false}>
        <DialogHeader className="sr-only">
          <DialogTitle>Command palette</DialogTitle>
          <DialogDescription>Cari modul atau aksi</DialogDescription>
        </DialogHeader>
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && filtered[0]) {
              e.preventDefault();
              run(filtered[0]);
            }
          }}
          placeholder="Cari modul atau aksi… (Ctrl+K)"
        />
        <div className="flex max-h-80 flex-col gap-0.5 overflow-y-auto">
          {filtered.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">Tidak ada hasil.</p>
          )}
          {sessionActions.length > 0 && (
            <div className="px-2 pt-2 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
              Sesi
            </div>
          )}
          {sessionActions.map((action) => (
            <Button
              key={action.id}
              variant="ghost"
              className="h-auto justify-start gap-2 px-2.5 py-2"
              onClick={() => run(action)}
            >
              <action.icon className="size-4 text-muted-foreground" />
              <span className="flex min-w-0 flex-1 flex-col items-start">
                <span className="truncate text-sm">{action.label}</span>
                {action.hint && (
                  <span className="truncate text-[11px] text-muted-foreground">{action.hint}</span>
                )}
              </span>
            </Button>
          ))}
          {searching && (
            <span className="px-2 py-1 text-[11px] text-muted-foreground">Mencari sesi…</span>
          )}
          {filtered.map((action) => (
            <Button
              key={action.id}
              variant="ghost"
              className="h-auto justify-start gap-2 px-2.5 py-2"
              onClick={() => run(action)}
            >
              <action.icon className="size-4 text-muted-foreground" />
              <span className="flex min-w-0 flex-1 flex-col items-start">
                <span className="text-sm">{action.label}</span>
                {action.hint && (
                  <span className="text-[11px] text-muted-foreground">{action.hint}</span>
                )}
              </span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
