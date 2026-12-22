import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PlayIcon, PlusIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "@/components/ui/toast";
import { hooksList, hooksSave, workspaceExec, type Hook, type Workshop } from "@/lib/invoke";

type HooksDialogProps = {
  open: boolean;
  workshop: Workshop | null;
  onClose: () => void;
};

export function HooksDialog({ open, workshop, onClose }: HooksDialogProps) {
  const [hooks, setHooks] = useState<Hook[]>([]);
  const [name, setName] = useState("");
  const [command, setCommand] = useState("");
  const [trigger, setTrigger] = useState("turn_end");
  const [busy, setBusy] = useState(false);
  const [lastOutput, setLastOutput] = useState("");

  const load = useCallback(async () => {
    if (!workshop) {
      setHooks([]);
      return;
    }
    try {
      setHooks(await hooksList(workshop.id));
    } catch (err: unknown) {
      toast.add({ title: "Gagal memuat hooks", description: String(err), type: "error" });
    }
  }, [workshop]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [open, load]);

  const persist = async (next: Hook[]) => {
    if (!workshop) return;
    setBusy(true);
    try {
      const saved = await hooksSave(workshop.id, next);
      setHooks(saved);
      toast.add({ title: "Hooks disimpan", description: workshop.name, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menyimpan hooks", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const add = (event: FormEvent) => {
    event.preventDefault();
    if (name.trim() === "" || command.trim() === "") return;
    const next = [
      ...hooks,
      { id: "", name: name.trim(), command: command.trim(), trigger },
    ];
    setName("");
    setCommand("");
    void persist(next);
  };

  const runHook = async (hook: Hook) => {
    if (!workshop) return;
    setBusy(true);
    try {
      const result = await workspaceExec(workshop.path, hook.command, 180);
      setLastOutput(result.output || `[exit ${result.exitCode ?? "?"}]`);
      toast.add({
        title: result.ok ? `Hook "${hook.name}" selesai` : `Hook "${hook.name}" gagal`,
        description: result.output.slice(0, 200),
        type: result.ok ? "success" : "error",
      });
    } catch (err: unknown) {
      toast.add({ title: "Hook gagal", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Hooks workspace</DialogTitle>
          <DialogDescription>
            Perintah yang dijalankan otomatis setelah satu giliran agent selesai (turn end) atau
            manual. Program dijalankan langsung tanpa shell.
          </DialogDescription>
        </DialogHeader>
        {!workshop ? (
          <p className="text-sm text-muted-foreground">Pilih ruang kerja dulu.</p>
        ) : (
          <>
            <p className="truncate font-mono text-[11px] text-muted-foreground">
              {workshop.name} · {workshop.path}
            </p>
            <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto">
              {hooks.length === 0 && (
                <p className="py-3 text-center text-sm text-muted-foreground">Belum ada hook.</p>
              )}
              {hooks.map((hook) => (
                <div key={hook.id || hook.name} className="flex items-center gap-2 rounded-lg border p-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-sm font-medium">
                      {hook.name}
                      <span className="rounded bg-muted px-1 font-mono text-[9px] text-muted-foreground">
                        {hook.trigger === "turn_end" ? "turn end" : "manual"}
                      </span>
                    </div>
                    <div className="truncate font-mono text-[11px] text-muted-foreground">
                      {hook.command}
                    </div>
                  </div>
                  <Button size="icon-sm" variant="outline" disabled={busy} onClick={() => void runHook(hook)} title="Jalankan sekarang">
                    <PlayIcon />
                  </Button>
                  <Button
                    size="icon-sm"
                    variant="ghost"
                    className="text-destructive"
                    disabled={busy}
                    onClick={() => void persist(hooks.filter((item) => item !== hook))}
                    title="Hapus hook"
                  >
                    <Trash2Icon />
                  </Button>
                </div>
              ))}
            </div>
            {lastOutput && (
              <pre className="max-h-32 overflow-auto rounded-md bg-muted/40 p-2 font-mono text-[11px] whitespace-pre-wrap">
                {lastOutput}
              </pre>
            )}
            <form onSubmit={add} className="flex flex-col gap-2 border-t pt-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nama (mis. Format)"
                  className="w-full sm:w-40"
                />
                <Input
                  value={command}
                  onChange={(event) => setCommand(event.target.value)}
                  placeholder="npm run format"
                  className="min-w-0 flex-1 font-mono text-xs"
                />
                <Select value={trigger} onValueChange={(next) => typeof next === "string" && setTrigger(next)}>
                  <SelectTrigger size="sm" className="w-full sm:w-28">
                    <SelectValue>{trigger === "turn_end" ? "turn end" : "manual"}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      <SelectItem value="turn_end">turn end</SelectItem>
                      <SelectItem value="manual">manual</SelectItem>
                    </SelectGroup>
                  </SelectContent>
                </Select>
              </div>
              <div className="flex justify-end">
                <Button type="submit" size="sm" disabled={busy || name.trim() === "" || command.trim() === ""}>
                  <PlusIcon data-icon="inline-start" />
                  Tambah hook
                </Button>
              </div>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
