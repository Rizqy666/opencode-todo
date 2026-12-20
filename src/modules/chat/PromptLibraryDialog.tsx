import { useEffect, useState, type FormEvent } from "react";
import { PlusIcon, SendIcon, Trash2Icon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { promptsAdd, promptsDelete, promptsList, type PromptItem } from "@/lib/invoke";

type PromptLibraryDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function PromptLibraryDialog({ open, onClose }: PromptLibraryDialogProps) {
  const [items, setItems] = useState<PromptItem[]>([]);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PromptItem | null>(null);

  useEffect(() => {
    if (!open) return undefined;
    let stopped = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      promptsList()
        .then((items) => {
          if (!stopped) setItems(items);
        })
        .catch((err: unknown) => {
          if (!stopped) {
            toast.add({ title: "Gagal memuat prompt", description: String(err), type: "error" });
          }
        })
        .finally(() => {
          if (!stopped) setLoading(false);
        });
    }, 0);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [open]);

  const add = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || title.trim() === "" || body.trim() === "") return;
    setBusy(true);
    try {
      const created = await promptsAdd(title.trim(), body.trim());
      setItems((prev) => [created, ...prev]);
      setTitle("");
      setBody("");
      toast.add({ title: "Prompt disimpan", description: created.title, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menyimpan prompt", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    const target = deleteTarget;
    setDeleteTarget(null);
    if (!target) return;
    try {
      await promptsDelete(target.id);
      setItems((prev) => prev.filter((item) => item.id !== target.id));
    } catch (err: unknown) {
      toast.add({ title: "Gagal menghapus prompt", description: String(err), type: "error" });
    }
  };

  const use = (item: PromptItem) => {
    window.dispatchEvent(new CustomEvent("opencode-todo.composer.insert", { detail: item.body }));
    onClose();
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Prompt library</DialogTitle>
          <DialogDescription>
            Simpan instruksi yang sering dipakai lalu kirim ke composer dengan satu klik.
          </DialogDescription>
        </DialogHeader>
        <div className="flex max-h-64 flex-col gap-1.5 overflow-y-auto">
          {loading && <Spinner className="m-3" />}
          {!loading && items.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">Belum ada prompt.</p>
          )}
          {items.map((item) => (
            <div key={item.id} className="flex items-start gap-2 rounded-lg border p-2">
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium">{item.title}</div>
                <div className="line-clamp-2 text-xs text-muted-foreground">{item.body}</div>
              </div>
              <Button size="sm" variant="outline" onClick={() => use(item)} title="Pakai di composer">
                <SendIcon data-icon="inline-start" />
                Pakai
              </Button>
              <Button
                size="icon-sm"
                variant="ghost"
                className="text-destructive"
                onClick={() => setDeleteTarget(item)}
                aria-label="Hapus prompt"
              >
                <Trash2Icon />
              </Button>
            </div>
          ))}
        </div>
        <form onSubmit={(e) => void add(e)} className="flex flex-col gap-2 border-t pt-3">
          <Input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Judul prompt (mis. Review keamanan)"
            maxLength={120}
          />
          <Textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            placeholder="Isi prompt…"
            className="h-24 resize-none text-sm"
          />
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={busy || title.trim() === "" || body.trim() === ""}>
              {busy ? <Spinner data-icon="inline-start" /> : <PlusIcon data-icon="inline-start" />}
              Simpan prompt
            </Button>
          </div>
        </form>
        <ConfirmDialog
          open={deleteTarget !== null}
          title="Hapus prompt"
          message={`Hapus prompt "${deleteTarget?.title ?? ""}"? Tidak bisa dipulihkan.`}
          confirmLabel="Hapus"
          danger
          onConfirm={() => void remove()}
          onCancel={() => setDeleteTarget(null)}
        />
      </DialogContent>
    </Dialog>
  );
}
