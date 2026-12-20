import { useEffect, useRef, useState, type FormEvent } from "react";
import { ChevronDownIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import {
  getExtensionsStatus,
  memoryProjects,
  type ExtensionsStatus,
  type WorkshopAdvanced,
} from "@/lib/invoke";
import { cn } from "@/lib/utils";
import { WorkshopAdvancedSection } from "./WorkshopAdvancedSection";
import { WorkshopBasicFields } from "./WorkshopBasicFields";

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
  const [preset, setPreset] = useState<string | null>(null);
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
        bundles: [...(current.bundles ?? [])],
        mode: current.mode === "redteam" ? "redteam" : undefined,
        memoryProjects: [...(current.memoryProjects ?? [])],
        permissionPreset: current.permissionPreset ?? undefined,
      });
      setPreset(null);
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
      const bundles = advanced.bundles ?? [];
      const mode = advanced.mode === "redteam" ? ("redteam" as const) : undefined;
      const preset =
        advanced.permissionPreset === "allow_edits" || advanced.permissionPreset === "allow_all"
          ? advanced.permissionPreset
          : undefined;
      const hasAdvanced =
        advanced.mcp.length > 0 ||
        advanced.skills.length > 0 ||
        advanced.plugins.length > 0 ||
        bundles.length > 0 ||
        mode === "redteam" ||
        memory.length > 0 ||
        preset !== undefined;
      const cleaned: WorkshopAdvanced | null = hasAdvanced
        ? {
            mcp: advanced.mcp.map((item) => item.trim()).filter(Boolean),
            skills: advanced.skills.map((item) => item.trim()).filter(Boolean),
            plugins: advanced.plugins.map((item) => item.trim()).filter(Boolean),
            bundles: bundles.map((item) => item.trim()).filter(Boolean),
            mode,
            memoryProjects: memory.map((item) => item.trim()).filter(Boolean),
            permissionPreset: preset ?? null,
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
          <WorkshopBasicFields
            name={name}
            path={path}
            onNameChange={setName}
            onPathChange={setPath}
          />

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
              <WorkshopAdvancedSection
                advanced={advanced}
                preset={preset}
                mcpOptions={mcpOptions}
                skillOptions={skillOptions}
                pluginOptions={pluginOptions}
                memoryOptions={memoryOptions}
                onAdvancedChange={(next) =>
                  setAdvanced((prev) => ({
                    ...next,
                    memoryProjects: prev.memoryProjects ?? [],
                  }))
                }
                onPresetChange={(next) => setPreset(next)}
                onExtensionsChanged={() => {
                  getExtensionsStatus()
                    .then(setExtensions)
                    .catch(() => {});
                }}
              />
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
