import { useState } from "react";
import { PauseIcon, PlayIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { farmSetPaused } from "@/lib/invoke";

type FarmPauseButtonProps = {
  paused: boolean;
  onChanged: () => void;
};

export function FarmPauseButton({ paused, onChanged }: FarmPauseButtonProps) {
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  const apply = async (next: boolean) => {
    setConfirmOpen(false);
    setBusy(true);
    try {
      const result = await farmSetPaused(next);
      toast.add({
        title: result.ok
          ? next
            ? "Farm dijeda"
            : "Farm dilanjutkan"
          : next
            ? "Gagal menjeda farm"
            : "Gagal melanjutkan farm",
        description: result.message,
        type: result.ok ? "success" : "error",
      });
      onChanged();
    } catch (err: unknown) {
      toast.add({ title: "Gagal mengubah status farm", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant={paused ? "default" : "outline"}
        disabled={busy}
        onClick={() => (paused ? void apply(false) : setConfirmOpen(true))}
      >
        {busy ? (
          <Spinner data-icon="inline-start" />
        ) : paused ? (
          <PlayIcon data-icon="inline-start" />
        ) : (
          <PauseIcon data-icon="inline-start" />
        )}
        {paused ? "Lanjutkan farm" : "Jeda farm"}
      </Button>
      <ConfirmDialog
        open={confirmOpen}
        title="Jeda farm sekarang?"
        message="Runner farm dan watchdog terjadwal akan dihentikan sementara supaya tidak terus mencoba saat provider menolak. Pool tetap aman; melanjutkan Farm TH nanti otomatis menghentikan Gretong."
        confirmLabel="Jeda"
        danger
        onConfirm={() => void apply(true)}
        onCancel={() => setConfirmOpen(false)}
      />
    </>
  );
}
