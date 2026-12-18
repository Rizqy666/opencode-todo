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
import { Textarea } from "@/components/ui/textarea";
import { pickFolder } from "@/lib/dialog";
import type { NewTodo } from "@/lib/invoke";

type TodoFormProps = {
  open: boolean;
  onAdd: (input: NewTodo) => Promise<void>;
  onClose: () => void;
};

export function TodoForm({ open, onAdd, onClose }: TodoFormProps) {
  const [title, setTitle] = useState("");
  const [prompt, setPrompt] = useState("");
  const [projectDir, setProjectDir] = useState("");
  const [model, setModel] = useState("");
  const [agent, setAgent] = useState("");
  const [priority, setPriority] = useState("1");
  const [busy, setBusy] = useState(false);

  const canSubmit =
    title.trim() !== "" && prompt.trim() !== "" && projectDir.trim() !== "" && !busy;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    try {
      await onAdd({
        title: title.trim(),
        prompt: prompt.trim(),
        projectDir: projectDir.trim(),
        model: model.trim() || null,
        agent: agent.trim() || null,
        priority: Number(priority),
      });
      setTitle("");
      setPrompt("");
      setModel("");
      setAgent("");
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tugas baru</DialogTitle>
          <DialogDescription>
            Masukkan tugas ke antrean. Hop akan mengerjakannya berurutan.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={(e) => void submit(e)} className="flex flex-col gap-4">
          <FieldGroup className="gap-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="todo-title">Judul</FieldLabel>
                <Input
                  id="todo-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="buatkan auth"
                  autoFocus
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="todo-dir">Folder project</FieldLabel>
                <div className="flex gap-2">
                  <Input
                    id="todo-dir"
                    value={projectDir}
                    onChange={(e) => setProjectDir(e.target.value)}
                    placeholder="D:\\laragon\\www\\app"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      void pickFolder("Pilih folder project").then(
                        (picked) => picked && setProjectDir(picked),
                      )
                    }
                  >
                    Pilih…
                  </Button>
                </div>
              </Field>
            </div>
            <Field>
              <FieldLabel htmlFor="todo-prompt">Prompt</FieldLabel>
              <Textarea
                id="todo-prompt"
                className="min-h-24 font-mono"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Buatkan halaman login dengan email + password..."
              />
            </Field>
            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="todo-model">Model</FieldLabel>
                <Input
                  id="todo-model"
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  placeholder="tokenharbor/deepseek-v4.1-flash:free"
                />
                <FieldDescription>Opsional.</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor="todo-agent">Agen</FieldLabel>
                <Input
                  id="todo-agent"
                  value={agent}
                  onChange={(e) => setAgent(e.target.value)}
                  placeholder="build"
                />
                <FieldDescription>Opsional.</FieldDescription>
              </Field>
            </div>
            <Field>
              <FieldLabel>Prioritas</FieldLabel>
              <Select
                value={priority}
                onValueChange={(next) => typeof next === "string" && setPriority(next)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Prioritas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="2">Tinggi</SelectItem>
                    <SelectItem value="1">Normal</SelectItem>
                    <SelectItem value="0">Rendah</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
            </Field>
          </FieldGroup>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Batal
            </Button>
            <Button type="submit" disabled={!canSubmit}>
              {busy && <Spinner data-icon="inline-start" />}
              Tambah ke antrean
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
