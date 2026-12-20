import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

type RotateKeyDialogProps = {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function RotateKeyDialog({ open, onConfirm, onCancel }: RotateKeyDialogProps) {
  return (
    <ConfirmDialog
      open={open}
      title="Rotasi key sekarang?"
      message="Keykeeper akan mengganti key aktif provider hop ke key berikutnya dari pool. Sesi yang sedang berjalan bisa ikut terdampak."
      confirmLabel="Rotate"
      danger
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  );
}
