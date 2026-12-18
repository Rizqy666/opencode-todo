import { useState, type FormEvent, type KeyboardEvent } from "react";
import { ArrowUpIcon, SquareIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

type ComposerProps = {
  disabled: boolean;
  running: boolean;
  onSend: (text: string) => Promise<void>;
  onStop: () => void;
  placeholder?: string;
};

export function Composer({
  disabled,
  running,
  onSend,
  onStop,
  placeholder = "Tulis pesan untuk hop…",
}: ComposerProps) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed || busy || disabled || running) return;
    setBusy(true);
    try {
      await onSend(trimmed);
      setText("");
    } finally {
      setBusy(false);
    }
  };

  const onSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submit();
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  };

  return (
    <form onSubmit={onSubmit} className="shrink-0 px-3 pt-2 pb-3">
      <div className="flex items-end gap-2 rounded-2xl border bg-background p-2 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder={running ? "Hop sedang bekerja…" : placeholder}
          className="max-h-48 min-h-10 flex-1 resize-none border-0 bg-transparent px-1.5 py-1.5 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
          disabled={disabled || busy || running}
        />
        {running ? (
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="rounded-full"
            onClick={onStop}
            aria-label="Stop"
          >
            <Spinner />
          </Button>
        ) : (
          <Button
            type="submit"
            size="icon"
            className="rounded-full"
            disabled={disabled || busy || text.trim() === ""}
            aria-label="Kirim"
          >
            {busy ? <Spinner /> : <ArrowUpIcon />}
          </Button>
        )}
      </div>
      <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
        <span>
          {running ? (
            <span className="inline-flex items-center gap-1.5">
              <SquareIcon className="size-2.5" />
              Klik tombol stop untuk membatalkan
            </span>
          ) : (
            "Enter kirim · Shift+Enter baris baru"
          )}
        </span>
        <span className="font-mono">hop</span>
      </div>
    </form>
  );
}
