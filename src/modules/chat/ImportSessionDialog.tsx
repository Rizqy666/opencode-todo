import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

type ImportSessionDialogProps = {
  open: boolean;
  onClose: () => void;
  onImport: (jsonText: string) => Promise<void>;
};

export function ImportSessionDialog({ open, onClose, onImport }: ImportSessionDialogProps) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (text.trim() === "" || busy) return;
    setBusy(true);
    setError(null);
    try {
      await onImport(text);
      setText("");
      onClose();
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Impor sesi JSON</DialogTitle>
          <DialogDescription>
            Tempel hasil ekspor JSON sesi hop (format <code>session export</code>), lalu impor.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder='{"info":{...},"messages":[...]}'
          className="min-h-40 font-mono text-xs"
        />
        {error && <p className="text-xs text-destructive">{error}</p>}
        <div className="flex justify-end gap-2">
          <Button variant="outline" onClick={onClose} disabled={busy}>
            Batal
          </Button>
          <Button disabled={busy || text.trim() === ""} onClick={() => void submit()}>
            {busy && <Spinner data-icon="inline-start" />}
            Impor
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
