import { useEffect, useState } from "react";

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
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import {
  extensionsSaveBundle,
  type BundleSkill,
  type ExtensionsStatus,
  type SkillBundle,
} from "@/lib/invoke";
import { BundleSkillPicker } from "./BundleSkillPicker";

type BundleEditorDialogProps = {
  open: boolean;
  initial: SkillBundle | null;
  extensions: ExtensionsStatus;
  onClose: () => void;
  onSaved: (bundles: SkillBundle[]) => void;
};

export function BundleEditorDialog({
  open,
  initial,
  extensions,
  onClose,
  onSaved,
}: BundleEditorDialogProps) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState<BundleSkill[]>([]);
  const [mcpNames, setMcpNames] = useState<string[]>([]);
  const [plugins, setPlugins] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => {
      setName(initial?.name ?? "");
      setDescription(initial?.description ?? "");
      setSkills(initial ? initial.skills.map((item) => ({ ...item })) : []);
      setMcpNames(initial ? initial.mcp.map((item) => item.name) : []);
      setPlugins(initial ? [...initial.plugins] : []);
      setError(null);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, initial]);

  const installedOptions = extensions.skills.map((skill) => skill.id);
  const mcpOptions = extensions.mcp.map((server) => server.name);
  const pluginOptions = Array.from(
    new Set([
      ...extensions.pluginConfig.map((item) => item.package),
      ...extensions.plugins.map((item) => item.id),
    ]),
  );

  const save = async () => {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const list = await extensionsSaveBundle({
        id: initial?.builtin === false ? initial.id : "",
        name,
        description,
        builtin: false,
        skills,
        mcp: mcpNames.map((item) => ({ name: item })),
        plugins,
      });
      onSaved(list);
      onClose();
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{initial ? "Edit paket" : "Buat paket custom"}</DialogTitle>
          <DialogDescription>
            Kumpulkan skill, MCP, dan plugin jadi satu paket yang bisa dipasang sekali klik.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-xs font-medium">
            Nama paket
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Paket frontend gw"
            />
          </label>
          <label className="flex flex-col gap-1 text-xs font-medium">
            Deskripsi
            <Input
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ringkas isi paket ini"
            />
          </label>

          <p className="text-[11px] text-muted-foreground">
            Skill masuk ke daftar skill, MCP ke server MCP, plugin ke plugin config. MCP/plugin baru
            harus terdaftar dulu di tab MCP/Plugin.
          </p>

          <BundleSkillPicker
            skills={skills}
            installedOptions={installedOptions}
            onChange={setSkills}
          />

          <MultiSelectField
            label="MCP server"
            options={mcpOptions}
            value={mcpNames}
            onChange={setMcpNames}
          />
          <MultiSelectField
            label="Plugin"
            options={pluginOptions}
            value={plugins}
            onChange={setPlugins}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Batal
          </Button>
          <Button
            type="button"
            disabled={saving || name.trim().length < 2}
            onClick={() => void save()}
          >
            {saving && <Spinner data-icon="inline-start" />}
            Simpan paket
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
