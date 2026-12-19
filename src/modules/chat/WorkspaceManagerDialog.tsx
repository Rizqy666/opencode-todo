import { useState } from "react";
import { FolderIcon, PlusIcon, SaveIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { toast } from "@/components/ui/toast";
import { pickFolder } from "@/lib/dialog";
import { workshopRemove, workshopUpdate, type Workshop } from "@/lib/invoke";

type WorkspaceManagerDialogProps = {
  open: boolean;
  workshops: Workshop[];
  onClose: () => void;
  onChanged: () => Promise<void>;
  onAdd: () => void;
  onDeleted: (id: string) => void;
};

function WorkspaceRow({
  workshop,
  onChanged,
}: {
  workshop: Workshop;
  onChanged: () => Promise<void>;
}) {
  const [name, setName] = useState(workshop.name);
  const [path, setPath] = useState(workshop.path);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const dirty = name.trim() !== workshop.name || path.trim() !== workshop.path;

  const save = async () => {
    if (busy || !dirty) return;
    setBusy(true);
    try {
      await workshopUpdate(workshop.id, name.trim(), path.trim(), workshop.advanced ?? null);
      await onChanged();
      toast.add({ title: "Ruang kerja diperbarui", description: name.trim(), type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal memperbarui", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setConfirmDelete(false);
    setBusy(true);
    try {
      await workshopRemove(workshop.id);
      await onChanged();
      toast.add({
        title: "Ruang kerja dihapus",
        description: "Sesi & tugas tetap ada, hanya label workspace-nya hilang.",
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menghapus", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const advanced = workshop.advanced;
  return (
    <div className="flex flex-col gap-2 rounded-lg border p-3">
      <div className="flex items-center gap-2">
        <FolderIcon className="size-4 shrink-0 text-muted-foreground" />
        <span className="text-sm font-medium">{workshop.name}</span>
        {advanced && (
          <Badge variant="secondary" className="text-[10px]">
            {advanced.mcp.length} MCP · {advanced.skills.length} skill · {advanced.plugins.length}{" "}
            plugin
          </Badge>
        )}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Nama workspace"
          className="h-8 text-xs"
        />
        <div className="flex gap-1.5">
          <Input
            value={path}
            onChange={(event) => setPath(event.target.value)}
            placeholder="Folder workspace"
            className="h-8 font-mono text-xs"
          />
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            title="Pilih folder"
            onClick={() =>
              void pickFolder("Pilih folder workspace").then((picked) => picked && setPath(picked))
            }
          >
            <FolderIcon />
          </Button>
        </div>
      </div>
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={busy || !dirty}
          onClick={() => void save()}
        >
          {busy ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
          Simpan
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive"
          disabled={busy}
          onClick={() => setConfirmDelete(true)}
        >
          <Trash2Icon data-icon="inline-start" />
          Hapus
        </Button>
      </div>
      <ConfirmDialog
        open={confirmDelete}
        title="Hapus ruang kerja"
        message={`Hapus ruang kerja "${workshop.name}"? Sesi dan tugas di folder itu tidak dihapus, hanya tidak lagi terkelompok ke workspace ini.`}
        confirmLabel="Hapus workspace"
        danger
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      />
    </div>
  );
}

export function WorkspaceManagerDialog({
  open,
  workshops,
  onClose,
  onChanged,
  onAdd,
  onDeleted,
}: WorkspaceManagerDialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Kelola ruang kerja</DialogTitle>
          <DialogDescription>
            Tambah, ubah nama/folder, atau hapus ruang kerja. Tidak ada batas jumlah ruang kerja.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          {workshops.length === 0 && (
            <p className="py-4 text-center text-sm text-muted-foreground">Belum ada ruang kerja.</p>
          )}
          {workshops.map((workshop) => (
            <WorkspaceRow
              key={`${workshop.id}-${workshop.name}-${workshop.path}`}
              workshop={workshop}
              onChanged={async () => {
                await onChanged();
                if (!workshops.some((item) => item.id === workshop.id)) onDeleted(workshop.id);
              }}
            />
          ))}
        </div>
        <div className="flex justify-between gap-2">
          <Button type="button" variant="outline" size="sm" onClick={onAdd}>
            <PlusIcon data-icon="inline-start" />
            Tambah ruang kerja
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={onClose}>
            Tutup
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
