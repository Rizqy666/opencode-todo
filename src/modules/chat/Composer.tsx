import { useState, type FormEvent, type KeyboardEvent } from "react";
import { SendHorizontalIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";

type ComposerProps = {
  disabled: boolean;
  onSend: (text: string) => Promise<void>;
};

export function Composer({ disabled, onSend }: ComposerProps) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const trimmed = text.trim();
    if (!trimmed || busy || disabled) return;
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
    <form onSubmit={onSubmit} className="flex shrink-0 flex-col gap-2 border-t bg-card p-3">
      <div className="flex items-end gap-2">
        <Textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={onKeyDown}
          placeholder="Tulis pesan untuk hop…"
          className="max-h-40 min-h-16 flex-1 resize-y"
          disabled={disabled || busy}
        />
        <Button
          type="submit"
          size="icon"
          disabled={disabled || busy || text.trim() === ""}
          aria-label="Kirim"
        >
          {busy ? <Spinner /> : <SendHorizontalIcon />}
        </Button>
      </div>
      <span className="text-[11px] text-muted-foreground">
        Enter kirim · Shift+Enter baris baru
      </span>
    </form>
  );
}
