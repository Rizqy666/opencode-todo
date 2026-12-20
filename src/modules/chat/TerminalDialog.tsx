import { useEffect, useRef, useState, type FormEvent } from "react";
import { EraserIcon, PlayIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { workspaceExec } from "@/lib/invoke";

type TerminalDialogProps = {
  open: boolean;
  directory: string;
  onClose: () => void;
};

export function TerminalDialog({ open, directory, onClose }: TerminalDialogProps) {
  const [input, setInput] = useState("");
  const [lines, setLines] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const outputRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setLines([`# Terminal workspace: ${directory}`, "# Program dijalankan langsung (tanpa shell). Operator | & > < ; tidak didukung."]);
    setHistory([]);
    setHistoryIndex(-1);
  }, [open, directory]);

  useEffect(() => {
    const node = outputRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [lines]);

  const run = async (event?: FormEvent) => {
    event?.preventDefault();
    const command = input.trim();
    if (!command || busy || !directory) return;
    setBusy(true);
    setHistory((prev) => [command, ...prev].slice(0, 50));
    setHistoryIndex(-1);
    setInput("");
    setLines((prev) => [...prev, `$ ${command}`]);
    try {
      const result = await workspaceExec(directory, command, 120);
      const output = result.output.trim();
      setLines((prev) => [
        ...prev,
        ...(output ? output.split("\n") : ["(tanpa output)"]),
        result.timedOut
          ? "[timeout]"
          : `[exit ${result.exitCode ?? "?"}]`,
      ]);
    } catch (err: unknown) {
      setLines((prev) => [...prev, String(err)]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Terminal</DialogTitle>
          <DialogDescription className="truncate font-mono text-[11px]">{directory}</DialogDescription>
        </DialogHeader>
        <div
          ref={outputRef}
          className="h-80 overflow-y-auto rounded-lg border bg-muted/30 p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap"
        >
          {lines.join("\n")}
        </div>
        <form onSubmit={(e) => void run(e)} className="flex gap-2">
          <Input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "ArrowUp" && history.length > 0) {
                event.preventDefault();
                const next = Math.min(history.length - 1, historyIndex + 1);
                setHistoryIndex(next);
                setInput(history[next] ?? "");
              } else if (event.key === "ArrowDown") {
                event.preventDefault();
                const next = Math.max(-1, historyIndex - 1);
                setHistoryIndex(next);
                setInput(next >= 0 ? (history[next] ?? "") : "");
              }
            }}
            placeholder="git status --short"
            className="flex-1 font-mono text-xs"
            autoFocus
          />
          <Button type="submit" size="sm" disabled={busy || input.trim() === "" || !directory}>
            {busy ? <Spinner data-icon="inline-start" /> : <PlayIcon data-icon="inline-start" />}
            Jalankan
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setLines([])}
            title="Bersihkan layar"
          >
            <EraserIcon />
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
