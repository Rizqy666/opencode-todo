import { useEffect, useRef, useState } from "react";
import { PlayIcon, SquareArrowOutUpRightIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  chatActive,
  chatCreateSession,
  chatMessages,
  chatSend,
  chatSetModel,
  type ModelOption,
} from "@/lib/invoke";
import { cn } from "@/lib/utils";

type CompareDialogProps = {
  open: boolean;
  models: ModelOption[];
  defaultModel: string;
  directory?: string | null;
  onClose: () => void;
  onOpenSession: (id: string) => void;
};

type CompareEntry = {
  model: string;
  sessionId: string;
  text: string;
  running: boolean;
};

function assistantText(messages: { role: string; parts?: { kind: string; text: string | null }[] }[]) {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.role !== "assistant") continue;
    const text = (message.parts ?? [])
      .filter((part) => part.kind === "text" && part.text)
      .map((part) => part.text)
      .join("\n")
      .trim();
    if (text) return text;
  }
  return "";
}

export function CompareDialog({
  open,
  models,
  defaultModel,
  directory,
  onClose,
  onOpenSession,
}: CompareDialogProps) {
  const [prompt, setPrompt] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [entries, setEntries] = useState<CompareEntry[]>([]);
  const [busy, setBusy] = useState(false);
  const [running, setRunning] = useState(false);
  const entriesRef = useRef<CompareEntry[]>([]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      entriesRef.current = [];
      setEntries([]);
      setRunning(false);
      const options = models.map((item) => `${item.providerId}/${item.modelId}`);
      const defaults = [defaultModel, ...options.filter((value) => value !== defaultModel)].filter(
        (value) => options.includes(value),
      );
      setSelected(defaults.slice(0, Math.min(3, defaults.length)));
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, models, defaultModel]);

  useEffect(() => {
    if (!running || entriesRef.current.length === 0) return undefined;
    let stopped = false;
    const tick = async () => {
      try {
        const activeIds = await chatActive();
        const next = await Promise.all(
          entriesRef.current.map(async (entry) => {
            const page = await chatMessages(entry.sessionId).catch(() => null);
            return {
              ...entry,
              text: page ? assistantText(page.messages) || entry.text : entry.text,
              running: activeIds.includes(entry.sessionId),
            };
          }),
        );
        if (stopped) return;
        entriesRef.current = next;
        setEntries(next);
        if (next.every((entry) => !entry.running)) setRunning(false);
      } catch {
        // coba lagi tick berikutnya
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 1500);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [running]);

  const toggle = (value: string) => {
    setSelected((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value],
    );
  };

  const start = async () => {
    const trimmed = prompt.trim();
    if (!trimmed || busy || selected.length < 2) return;
    setBusy(true);
    try {
      const created: CompareEntry[] = [];
      for (const value of selected) {
        const slash = value.indexOf("/");
        const providerId = value.slice(0, slash);
        const modelId = value.slice(slash + 1);
        const session = await chatCreateSession(
          `Banding · ${modelId.split("/").pop() ?? modelId}`,
          directory ?? null,
          null,
        );
        await chatSetModel(session.id, providerId, modelId);
        await chatSend(session.id, trimmed);
        created.push({ model: value, sessionId: session.id, text: "", running: true });
      }
      entriesRef.current = created;
      setEntries(created);
      setRunning(true);
      toast.add({ title: "Perbandingan dimulai", description: `${created.length} model`, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal mulai perbandingan", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const options = models.map((item) => `${item.providerId}/${item.modelId}`);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-5xl">
        <DialogHeader>
          <DialogTitle>Bandingkan model</DialogTitle>
          <DialogDescription>
            Kirim prompt yang sama ke 2–3 model, lihat jawabannya berdampingan.
          </DialogDescription>
        </DialogHeader>
        {entries.length === 0 ? (
          <div className="flex flex-col gap-3">
            <Textarea
              value={prompt}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder="Tulis prompt untuk dibandingkan…"
              className="h-24 resize-none text-sm"
            />
            <div className="flex flex-wrap gap-1.5">
              {options.map((value) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => toggle(value)}
                  className={cn(
                    "rounded-md border px-2 py-1 font-mono text-[11px] transition-colors",
                    selected.includes(value)
                      ? "border-primary/40 bg-primary/10"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {value}
                </button>
              ))}
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                {selected.length} model dipilih (min 2)
              </span>
              <Button
                size="sm"
                disabled={busy || prompt.trim() === "" || selected.length < 2}
                onClick={() => void start()}
              >
                {busy ? <Spinner data-icon="inline-start" /> : <PlayIcon data-icon="inline-start" />}
                Mulai
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex max-h-[64vh] flex-col gap-2 overflow-y-auto">
            <div className="grid gap-2 lg:grid-cols-2 xl:grid-cols-3">
              {entries.map((entry) => (
                <div key={entry.sessionId} className="flex min-w-0 flex-col rounded-lg border">
                  <div className="flex items-center gap-2 border-b px-2 py-1.5">
                    <span className="min-w-0 flex-1 truncate font-mono text-[11px]">{entry.model}</span>
                    {entry.running && <Spinner className="size-3" />}
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      title="Buka sesi"
                      onClick={() => {
                        onOpenSession(entry.sessionId);
                        onClose();
                      }}
                    >
                      <SquareArrowOutUpRightIcon className="size-3.5" />
                    </Button>
                  </div>
                  <div className="max-h-72 overflow-y-auto p-2 text-xs whitespace-pre-wrap">
                    {entry.text || (entry.running ? "Menunggu jawaban…" : "(kosong)")}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  entriesRef.current = [];
                  setEntries([]);
                  setRunning(false);
                }}
              >
                Bandingkan lagi
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
