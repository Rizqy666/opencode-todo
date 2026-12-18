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
};

export function CommandPalette({ open, onOpenChange, actions }: CommandPaletteProps) {
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => setQuery(""), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const filtered = actions.filter((action) =>
    `${action.label} ${action.hint ?? ""}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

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
