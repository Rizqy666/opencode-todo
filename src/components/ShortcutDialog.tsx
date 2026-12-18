import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const SHORTCUTS = [
  { keys: "Ctrl + K", label: "Command palette" },
  { keys: "Ctrl + 1…9", label: "Pindah modul" },
  { keys: "Ctrl + /", label: "Daftar shortcut" },
  { keys: "Enter", label: "Kirim pesan" },
  { keys: "Shift + Enter", label: "Baris baru" },
  { keys: "Shift + Tab", label: "Ganti level reasoning (jika aktif)" },
  { keys: "Ctrl + V", label: "Tempel gambar/tangkapan layar" },
  { keys: "Esc", label: "Tutup dialog/menu" },
];

type ShortcutDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

export function ShortcutDialog({ open, onOpenChange }: ShortcutDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Shortcut keyboard</DialogTitle>
          <DialogDescription>Shortcut yang aktif di aplikasi ini.</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col">
          {SHORTCUTS.map((shortcut) => (
            <div
              key={shortcut.keys}
              className="flex items-center justify-between border-b py-1.5 text-sm last:border-b-0"
            >
              <span className="text-muted-foreground">{shortcut.label}</span>
              <kbd className="rounded border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
                {shortcut.keys}
              </kbd>
            </div>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
