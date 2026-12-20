import { useCallback, useEffect, useState } from "react";
import { SaveIcon, SparklesIcon } from "lucide-react";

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
import { memoryAppend, memoryDocs, memorySave, type MemoryDoc } from "@/lib/invoke";

const DOC_LABELS: Record<string, string> = {
  "AGENTS.md": "AGENTS.md",
  "CLAUDE.md": "CLAUDE.md",
  "GEMINI.md": "GEMINI.md",
  ".opencode/memory.md": "Memori (.opencode/memory.md)",
};

type MemoryDialogProps = {
  open: boolean;
  directory: string;
  summaryText?: string;
  onClose: () => void;
};

export function MemoryDialog({ open, directory, summaryText, onClose }: MemoryDialogProps) {
  const [docs, setDocs] = useState<MemoryDoc[]>([]);
  const [active, setActive] = useState("AGENTS.md");
  const [content, setContent] = useState("");
  const [original, setOriginal] = useState("");
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!directory) return;
    setLoading(true);
    try {
      const list = await memoryDocs(directory);
      setDocs(list);
      const current = list.find((doc) => doc.name === active) ?? list[0];
      if (current) {
        setActive(current.name);
        setContent(current.content);
        setOriginal(current.content);
      }
    } catch (err: unknown) {
      toast.add({ title: "Gagal memuat memori", description: String(err), type: "error" });
    } finally {
      setLoading(false);
    }
  }, [directory, active]);

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, directory]);

  const pick = (name: string) => {
    const doc = docs.find((item) => item.name === name);
    setActive(name);
    setContent(doc?.content ?? "");
    setOriginal(doc?.content ?? "");
  };

  const save = async () => {
    if (!directory || busy) return;
    setBusy(true);
    try {
      await memorySave(directory, active, content);
      setOriginal(content);
      toast.add({ title: "Memori disimpan", description: active, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menyimpan memori", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const appendSummary = async () => {
    if (!directory || busy || !summaryText?.trim()) return;
    setBusy(true);
    try {
      const stamp = new Date().toLocaleString("id-ID");
      const entry = `## Ringkasan sesi — ${stamp}\n\n${summaryText.trim().slice(0, 4000)}`;
      await memoryAppend(directory, ".opencode/memory.md", entry);
      await load();
      toast.add({ title: "Ringkasan ditambahkan ke memori", type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menambah ringkasan", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const dirty = content !== original;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Memori workspace</DialogTitle>
          <DialogDescription className="truncate font-mono text-[11px]">{directory}</DialogDescription>
        </DialogHeader>
        {!directory && <p className="text-sm text-muted-foreground">Pilih ruang kerja dulu.</p>}
        {directory && (
          <>
            <div className="flex flex-wrap gap-1">
              {docs.map((doc) => (
                <Button
                  key={doc.name}
                  type="button"
                  size="sm"
                  variant={active === doc.name ? "default" : "outline"}
                  onClick={() => pick(doc.name)}
                >
                  {DOC_LABELS[doc.name] ?? doc.name}
                  {!doc.exists && <span className="text-[10px] opacity-60">(baru)</span>}
                </Button>
              ))}
            </div>
            {loading ? (
              <Spinner className="m-6" />
            ) : (
              <Textarea
                value={content}
                onChange={(event) => setContent(event.target.value)}
                spellCheck={false}
                className="h-72 resize-none font-mono text-xs"
                placeholder="Belum ada isi. Tulis aturan/memori untuk agent…"
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={busy || !summaryText?.trim()}
                onClick={() => void appendSummary()}
                title="Tambahkan jawaban terakhir sebagai ringkasan ke .opencode/memory.md"
              >
                <SparklesIcon data-icon="inline-start" />
                Tambah ringkasan sesi
              </Button>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  disabled={!dirty || busy}
                  onClick={() => setContent(original)}
                >
                  Reset
                </Button>
                <Button type="button" size="sm" disabled={!dirty || busy} onClick={() => void save()}>
                  {busy ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
                  Simpan
                </Button>
              </div>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
