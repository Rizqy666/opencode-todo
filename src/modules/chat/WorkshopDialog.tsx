import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDownIcon } from "lucide-react";

import { DevPresetBar } from "@/components/DevPresetBar";
import { MultiSelectField } from "@/components/MultiSelectField";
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
import {
  getExtensionsStatus,
  memoryProjects,
  type ExtensionsStatus,
  type WorkshopAdvanced,
} from "@/lib/invoke";
import { cn } from "@/lib/utils";

type WorkshopDialogProps = {
  open: boolean;
  onClose: () => void;
  defaults: WorkshopAdvanced;
  onCreate: (name: string, path: string, advanced: WorkshopAdvanced | null) => Promise<void>;
};

export function WorkshopDialog({ open, onClose, defaults, onCreate }: WorkshopDialogProps) {
  const [name, setName] = useState("");
  const [path, setPath] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [advanced, setAdvanced] = useState<WorkshopAdvanced>(defaults);
  const [extensions, setExtensions] = useState<ExtensionsStatus | null>(null);
  const [memoryOptions, setMemoryOptions] = useState<string[]>([]);
  const defaultsRef = useRef(defaults);

  useEffect(() => {
    defaultsRef.current = defaults;
  });

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      const current = defaultsRef.current;
      setAdvanced({
        mcp: [...current.mcp],
        skills: [...current.skills],
        plugins: [...current.plugins],
        memoryProjects: [...(current.memoryProjects ?? [])],
      });
      setShowAdvanced(false);
      setError(null);
      getExtensionsStatus()
        .then(setExtensions)
        .catch(() => {});
      memoryProjects()
        .then((items) => setMemoryOptions(items.map((item) => item.name)))
        .catch(() => {});
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (busy || name.trim() === "" || path.trim() === "") return;
    setBusy(true);
    setError(null);
    try {
      const memory = advanced.memoryProjects ?? [];
      const hasAdvanced =
        advanced.mcp.length > 0 ||
        advanced.skills.length > 0 ||
        advanced.plugins.length > 0 ||
        memory.length > 0;
      const cleaned: WorkshopAdvanced | null = hasAdvanced
        ? {
            mcp: advanced.mcp.map((item) => item.trim()).filter(Boolean),
            skills: advanced.skills.map((item) => item.trim()).filter(Boolean),
            plugins: advanced.plugins.map((item) => item.trim()).filter(Boolean),
            memoryProjects: memory.map((item) => item.trim()).filter(Boolean),
          }
        : null;
      await onCreate(name.trim(), path.trim(), cleaned);
      setName("");
      setPath("");
      onClose();
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  const mcpOptions = extensions?.mcp.map((server) => server.name) ?? [];
  const skillOptions = extensions?.skills.map((skill) => skill.id) ?? [];
  const pluginOptions = Array.from(
    new Set([
      ...(extensions?.pluginConfig.map((item) => item.package) ?? []),
      ...(extensions?.plugins.map((item) => item.id) ?? []),
    ]),
  );

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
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

          <div className="flex flex-col gap-3 rounded-lg border bg-muted/20 p-3">
            <button
              type="button"
              onClick={() => setShowAdvanced((prev) => !prev)}
              className="flex items-center justify-between gap-2 text-left"
            >
              <span className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">Lanjutan · MCP, skill, plugin</span>
                <span className="text-[11px] text-muted-foreground">
                  Default dari Pengaturan. Biarkan kosong untuk memakai default.
                </span>
              </span>
              <ChevronDownIcon
                className={cn(
                  "size-4 shrink-0 text-muted-foreground transition-transform",
                  showAdvanced && "rotate-180",
                )}
              />
            </button>
            {showAdvanced && (
              <div className="flex flex-col gap-4 border-t pt-3">
                <DevPresetBar
                  onApplied={(next) => {
                    setAdvanced((prev) => ({
                      ...next,
                      memoryProjects: prev.memoryProjects ?? [],
                    }));
                    getExtensionsStatus()
                      .then(setExtensions)
                      .catch(() => {});
                  }}
                />
                <MultiSelectField
                  label="MCP server"
                  options={mcpOptions}
                  value={advanced.mcp}
                  onChange={(mcp) => setAdvanced((prev) => ({ ...prev, mcp }))}
                />
                <MultiSelectField
                  label="Skill"
                  options={skillOptions}
                  value={advanced.skills}
                  onChange={(skills) => setAdvanced((prev) => ({ ...prev, skills }))}
                />
                <MultiSelectField
                  label="Plugin"
                  options={pluginOptions}
                  value={advanced.plugins}
                  onChange={(plugins) => setAdvanced((prev) => ({ ...prev, plugins }))}
                />
                <MultiSelectField
                  label="Memori codebase (link sesi lain)"
                  description="Project terindeks codebase-memory-mcp yang boleh dibaca sesi di workspace ini."
                  options={memoryOptions}
                  value={advanced.memoryProjects ?? []}
                  onChange={(memoryProjects) =>
                    setAdvanced((prev) => ({ ...prev, memoryProjects }))
                  }
                />
              </div>
            )}
          </div>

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
