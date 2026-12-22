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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { pickFolder } from "@/lib/dialog";
import type { ChatAgent } from "@/lib/invoke";

type NewSessionDialogProps = {
  open: boolean;
  agents: ChatAgent[];
  initialDirectory?: string;
  onClose: () => void;
  onCreate: (title: string | null, directory: string | null, agent: string | null) => Promise<void>;
};

export function NewSessionDialog({
  open,
  agents,
  initialDirectory = "",
  onClose,
  onCreate,
}: NewSessionDialogProps) {
  const [title, setTitle] = useState("");
  const [directory, setDirectory] = useState(initialDirectory);
  const [agent, setAgent] = useState("build");
  const [busy, setBusy] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      await onCreate(title.trim() || null, directory.trim() || null, agent || null);
      setTitle("");
      setDirectory("");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Sesi baru</DialogTitle>
          <DialogDescription>
            Buat sesi percakapan baru dengan folder project tertentu.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <Field>
              <FieldLabel htmlFor="session-title">Judul</FieldLabel>
              <Input
                id="session-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Opsional"
                autoFocus
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="session-dir">Folder project</FieldLabel>
              <div className="flex gap-2">
                <Input
                  id="session-dir"
                  value={directory}
                  onChange={(e) => setDirectory(e.target.value)}
                  placeholder="D:\\laragon\\www\\app"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    void pickFolder("Pilih folder project").then(
                      (picked) => picked && setDirectory(picked),
                    )
                  }
                >
                  Pilih…
                </Button>
              </div>
              <FieldDescription>Kosongkan untuk memakai folder default service.</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>Agen</FieldLabel>
              <Select
                value={agent}
                onValueChange={(next) => typeof next === "string" && setAgent(next)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Pilih agen">
                    {agents.find((item) => item.id === agent)?.name ?? "Pilih agen"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {agents.map((item) => (
                      <SelectItem key={item.id} value={item.id}>
                        {item.name}
                      </SelectItem>
                    ))}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              {busy && <Spinner data-icon="inline-start" />}
              Buat sesi
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
