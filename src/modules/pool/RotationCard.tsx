import { useState } from "react";
import { RefreshCwIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { poolForceRotate, type AutoRotateStatus, type RotationInfo } from "@/lib/invoke";

type RotationCardProps = {
  rotation: RotationInfo | null;
  activeLabel: string | null;
  autoRotate: AutoRotateStatus | null;
  onRotated: () => void;
  onToggleAutoRotate: (enabled: boolean) => Promise<void>;
};

export function RotationCard({
  rotation,
  activeLabel,
  autoRotate,
  onRotated,
  onToggleAutoRotate,
}: RotationCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toggling, setToggling] = useState(false);

  const rotate = async () => {
    setConfirmOpen(false);
    setBusy(true);
    try {
      const message = await poolForceRotate();
      toast.add({ title: "Rotasi key selesai", description: message, type: "success" });
      onRotated();
    } catch (err: unknown) {
      toast.add({ title: "Rotasi key gagal", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const toggleAuto = async (next: boolean) => {
    setToggling(true);
    try {
      await onToggleAutoRotate(next);
    } finally {
      setToggling(false);
    }
  };

  const autoDisabled = !autoRotate || !autoRotate.exists || toggling;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <RefreshCwIcon className="size-4 text-muted-foreground" />
          Rotasi key
          {rotation?.ok && <Badge variant="default">terakhir sukses</Badge>}
          {rotation && !rotation.ok && <Badge variant="destructive">terakhir gagal</Badge>}
        </CardTitle>
        <CardDescription>
          Rotasi manual menjalankan <code>rotate_now.py</code>; rotasi otomatis menjalankan guard
          terjadwal tiap 2 menit untuk menjaga key aktif tetap sehat.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1 text-xs">
            <span>
              Aktif sekarang: <span className="font-mono">{activeLabel ?? "tidak diketahui"}</span>
            </span>
            {rotation ? (
              <span className="text-muted-foreground">
                {rotation.fromLabel ?? "?"} → {rotation.toLabel ?? "?"}
                {rotation.at ? ` · ${new Date(rotation.at).toLocaleString("id-ID")}` : ""}
              </span>
            ) : (
              <span className="text-muted-foreground">Belum ada riwayat rotasi.</span>
            )}
          </div>
          <Button
            size="sm"
            variant="destructive"
            disabled={busy}
            onClick={() => setConfirmOpen(true)}
          >
            {busy && <Spinner data-icon="inline-start" />}
            Rotasi manual
          </Button>
        </div>
        <div className="flex items-start justify-between gap-4 rounded-lg border bg-muted/20 px-3 py-2.5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-medium">Rotasi otomatis (guard)</span>
            <span className="text-xs text-muted-foreground">
              {!autoRotate
                ? "Memuat status tugas terjadwal…"
                : !autoRotate.exists
                  ? `Tugas terjadwal ${autoRotate.task} tidak ditemukan.`
                  : autoRotate.enabled
                    ? "Aktif — guard mengecek key aktif tiap 2 menit dan rotate bila perlu."
                    : "Nonaktif — key hanya berganti lewat rotasi manual atau plugin."}
            </span>
          </div>
          {toggling ? (
            <Spinner className="mt-0.5 size-4 shrink-0" />
          ) : (
            <Switch
              checked={autoRotate?.enabled ?? false}
              disabled={autoDisabled}
              onCheckedChange={(next) => void toggleAuto(next)}
              aria-label="Rotasi otomatis"
            />
          )}
        </div>
      </CardContent>
      <ConfirmDialog
        open={confirmOpen}
        title="Rotasi key sekarang?"
        message="Keykeeper akan mengganti key aktif provider hop ke key berikutnya dari pool. Sesi yang sedang berjalan bisa ikut terdampak."
        confirmLabel="Rotate"
        danger
        onConfirm={() => void rotate()}
        onCancel={() => setConfirmOpen(false)}
      />
    </Card>
  );
}
