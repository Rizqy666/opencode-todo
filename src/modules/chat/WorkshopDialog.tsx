import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { pickFolder } from "@/lib/dialog";

type WorkshopDialogProps = {
  open: boolean;
  onClose: () => void;
  onCreate: (name: string, path: string) => Promise<void>;
};

export function WorkshopDialog({ open, onClose, onCreate }: WorkshopDialogProps) {
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || name.trim() === "" || path.trim() === "") return;
    setBusy(true);
    setError(null);
    try {
      await onCreate(name.trim(), path.trim());
      setName("");
      setPath("");
      onClose();
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Ruang kerja baru</DialogTitle>
          <DialogDescription>
            Petakan folder kerja. Sesi dan tugas di folder itu masuk ruang kerja ini.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor="workshop-name">Nama</FieldLabel>
              <Input
                id="workshop-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="opencode-todo"
                autoFocus
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="workshop-path">Folder</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="workshop-path"
                  value={path}
                  onChange={(e) => setPath(e.target.value)}
                  placeholder="D:\\laragon\\www\\opencode-todo"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    void pickFolder("Pilih folder workspace").then(
                      (picked) => picked && setPath(picked),
                    )
                  }
                >
                  Pilih…
                </Button>
              </div>
              <FieldDescription>Folder harus sudah ada.</FieldDescription>
            </Field>
          </FieldGroup>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={busy || name.trim() === "" || path.trim() === ""}>
              {busy && <Spinner data-icon="inline-start" />}
              Simpan
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
