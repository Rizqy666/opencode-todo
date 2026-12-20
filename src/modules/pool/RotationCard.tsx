import { useState } from "react";
import { RefreshCwIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { poolForceRotate, type RotationInfo } from "@/lib/invoke";

type RotationCardProps = {
  rotation: RotationInfo | null;
  activeLabel: string | null;
  onRotated: () => void;
};

export function RotationCard({ rotation, activeLabel, onRotated }: RotationCardProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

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
          Hasil rotasi terakhir dari guard keykeeper dan tombol force rotate (menjalankan{" "}
          <code>rotate_now.py</code>).
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1 text-xs">
          <span>
            Aktif sekarang:{" "}
            <span className="font-mono">{activeLabel ?? "tidak diketahui"}</span>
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
          Force rotate
        </Button>
      </CardContent>
      <ConfirmDialog
        open={confirmOpen}
        title="Force rotate key sekarang?"
        message="Keykeeper akan mengganti key aktif provider hop saat ini ke key berikutnya dari pool. Sesi yang sedang berjalan bisa ikut terdampak."
        confirmLabel="Rotate"
        danger
        onConfirm={() => void rotate()}
        onCancel={() => setConfirmOpen(false)}
      />
    </Card>
  );
}
