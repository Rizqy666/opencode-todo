import { useCallback, useEffect, useState } from "react";
import { PlusIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import {
  extensionsApplyBundle,
  extensionsBundles,
  extensionsDeleteBundle,
  type ExtensionsStatus,
  type SkillBundle,
} from "@/lib/invoke";
import { BundleCard } from "./BundleCard";
import { BundleEditorDialog } from "./BundleEditorDialog";

type BundlesTabProps = {
  extensions: ExtensionsStatus;
  onChanged: () => Promise<void>;
  onRestart: () => void;
};

export function BundlesTab({ extensions, onChanged, onRestart }: BundlesTabProps) {
  const [bundles, setBundles] = useState<SkillBundle[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<SkillBundle | null>(null);
  const [deleting, setDeleting] = useState<SkillBundle | null>(null);

  const load = useCallback(async () => {
    try {
      setBundles(await extensionsBundles());
    } catch (err: unknown) {
      toast.add({ title: "Gagal memuat paket", description: String(err), type: "error" });
      setBundles([]);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const apply = async (bundle: SkillBundle) => {
    if (busy) return;
    setBusy(bundle.id);
    try {
      const result = await extensionsApplyBundle(bundle.id);
      toast.add({
        title: `Paket ${bundle.name} diterapkan`,
        description:
          result.messages.length > 0
            ? result.messages.join(" · ")
            : `${result.skills.length} skill, ${result.mcp.length} MCP, ${result.plugins.length} plugin siap dipilih.`,
        type: "success",
      });
      await onChanged();
      if (result.installed) onRestart();
    } catch (err: unknown) {
      toast.add({ title: "Gagal menerapkan paket", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const duplicate = (bundle: SkillBundle) => {
    setEditing({
      ...bundle,
      id: "",
      name: `${bundle.name} (copy)`,
      builtin: false,
    });
    setEditorOpen(true);
  };

  const confirmDelete = async () => {
    const target = deleting;
    setDeleting(null);
    if (!target) return;
    try {
      const list = await extensionsDeleteBundle(target.id);
      setBundles(list);
      toast.add({ title: `Paket ${target.name} dihapus`, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menghapus paket", description: String(err), type: "error" });
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          Paket bawaan siap pakai (caveman, ponytail, dll) atau buat paket custom dari skill & MCP
          yang ada. Pasang = unduh skill yang belum ada lalu pilihkan untuk ruang kerja.
        </p>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => {
            setEditing(null);
            setEditorOpen(true);
          }}
        >
          <PlusIcon data-icon="inline-start" />
          Buat paket
        </Button>
      </div>

      {bundles === null ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-28" />
          ))}
        </div>
      ) : (
        bundles.map((bundle) => (
          <BundleCard
            key={bundle.id}
            bundle={bundle}
            busy={busy === bundle.id}
            disabled={busy !== null}
            onApply={() => void apply(bundle)}
            onDuplicate={() => duplicate(bundle)}
            onEdit={() => {
              setEditing(bundle);
              setEditorOpen(true);
            }}
            onDelete={() => setDeleting(bundle)}
          />
        ))
      )}

      <BundleEditorDialog
        open={editorOpen}
        initial={editing}
        extensions={extensions}
        onClose={() => setEditorOpen(false)}
        onSaved={(list) => {
          setBundles(list);
          toast.add({ title: "Paket disimpan", type: "success" });
        }}
      />

      <ConfirmDialog
        open={deleting !== null}
        title="Hapus paket custom"
        message={`Paket "${deleting?.name ?? ""}" akan dihapus. Skill yang sudah terpasang tidak ikut terhapus.`}
        confirmLabel="Hapus"
        danger
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleting(null)}
      />
    </div>
  );
}
