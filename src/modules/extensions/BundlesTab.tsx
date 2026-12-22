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
  toggleMcp,
  togglePlugin,
  toggleSkill,
  type ExtensionsStatus,
  type SkillBundle,
} from "@/lib/invoke";
import { BundleCard } from "./BundleCard";
import { BundleEditorDialog } from "./BundleEditorDialog";
import { ListToolbar } from "./ListToolbar";
import { useListPager } from "./useListPager";

type BundlesTabProps = {
  extensions: ExtensionsStatus;
  onChanged: () => Promise<void>;
  onRestart: () => void;
};

const bundleSearch = (bundle: SkillBundle) =>
  `${bundle.name} ${bundle.id} ${bundle.description} ${bundle.builtin ? "bawaan" : "custom"}`;

export function BundlesTab({ extensions, onChanged, onRestart }: BundlesTabProps) {
  const [bundles, setBundles] = useState<SkillBundle[] | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editing, setEditing] = useState<SkillBundle | null>(null);
  const [deleting, setDeleting] = useState<SkillBundle | null>(null);
  const [toggling, setToggling] = useState<string | null>(null);
  const pager = useListPager(bundles ?? [], bundleSearch);

  const runToggle = async (key: string, action: () => Promise<void>, needsRestart: boolean) => {
    if (toggling) return;
    setToggling(key);
    try {
      await action();
      await onChanged();
      if (needsRestart) onRestart();
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah status", description: String(err), type: "error" });
    } finally {
      setToggling(null);
    }
  };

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
          yang ada. Pasang = unduh/aktifkan isi paket lalu pilihkan untuk ruang kerja. Klik chip
          skill/mcp/plugin untuk switch on/off.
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
        <div className="flex flex-col gap-3">
          <ListToolbar
            query={pager.query}
            onQueryChange={pager.setQuery}
            placeholder="Cari paket (nama, id, deskripsi)…"
            page={pager.page}
            pageCount={pager.pageCount}
            filteredCount={pager.filteredCount}
            total={pager.total}
            onPageChange={pager.setPage}
          />
          {pager.filteredCount === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              Tidak ada paket yang cocok.
            </p>
          ) : (
            pager.paged.map((bundle) => (
              <BundleCard
                key={bundle.id}
                bundle={bundle}
                extensions={extensions}
                busy={busy === bundle.id}
                disabled={busy !== null || toggling !== null}
                toggling={toggling}
                onApply={() => void apply(bundle)}
                onDuplicate={() => duplicate(bundle)}
                onEdit={() => {
                  setEditing(bundle);
                  setEditorOpen(true);
                }}
                onDelete={() => setDeleting(bundle)}
                onToggleSkill={(id, enabled) =>
                  void runToggle(`skill:${id}`, () => toggleSkill(id, enabled), true)
                }
                onToggleMcp={(name, connect) =>
                  void runToggle(`mcp:${name}`, () => toggleMcp(name, connect), false)
                }
                onTogglePlugin={(pkg, enabled) =>
                  void runToggle(`plugin:${pkg}`, () => togglePlugin(pkg, enabled), true)
                }
              />
            ))
          )}
        </div>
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
