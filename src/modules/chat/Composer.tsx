import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { ArrowUpIcon, PaperclipIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import type { ChatCommand, ChatFileInput } from "@/lib/invoke";
import { ComposerTools } from "./ComposerTools";

type ComposerProps = {
  disabled: boolean;
  running: boolean;
  onSend: (text: string, files: ChatFileInput[]) => Promise<void>;
  onStop: () => void;
  commands: ChatCommand[];
  toolbar?: ReactNode;
  placeholder?: string;
  draftKey?: string;
};

type Attachment = { name: string; uri: string; size: number };

const MAX_FILE_BYTES = 20 * 1024 * 1024;
const MAX_FILES = 5;

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error(`gagal membaca ${file.name}`));
    reader.readAsDataURL(file);
  });
}

function isImageAttachment(file: Attachment): boolean {
  return file.uri.startsWith("data:image") || /\.(png|jpe?g|webp|gif|bmp)$/i.test(file.name);
}

export function Composer({
  disabled,
  running,
  onSend,
  onStop,
  commands,
  toolbar,
  placeholder = "Tulis pesan untuk hop…",
  draftKey,
}: ComposerProps) {
  const draftStorageKey = draftKey ? `opencode-todo.chat.draft.${draftKey}` : null;
  const [text, setText] = useState(() =>
    draftStorageKey ? (localStorage.getItem(draftStorageKey) ?? "") : "",
  );
  const [busy, setBusy] = useState(false);
  const [files, setFiles] = useState<Attachment[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const processRef = useRef<(files: File[]) => Promise<void>>(async () => {});
  const builtins: ChatCommand[] = [
    { name: "compact", description: "Ringkas konteks sesi (pindahkan riwayat lama)" },
    { name: "undo", description: "Batalkan pesan terakhir (revert sesi)" },
    { name: "fork", description: "Duplikat sesi ini jadi sesi baru" },
  ];
  const allCommands: ChatCommand[] = [
    ...builtins.filter((builtin) => !commands.some((c) => c.name === builtin.name)),
    ...commands,
  ];
  const commandQuery =
    text.startsWith("/") && !text.slice(1).includes(" ") ? text.slice(1).toLowerCase() : null;
  const commandMatches =
    commandQuery === null
      ? []
      : allCommands
          .filter((command) => command.name.toLowerCase().includes(commandQuery))
          .slice(0, 8);
  const hasContent = text.trim() !== "" || files.length > 0;

  const updateText = (value: string) => {
    setText(value);
    if (!draftStorageKey) return;
    try {
      if (value === "") localStorage.removeItem(draftStorageKey);
      else localStorage.setItem(draftStorageKey, value);
    } catch {
      // abaikan quota
    }
  };

  useEffect(() => {
    const onInsert = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail !== "string" || detail.trim() === "") return;
      setText(detail);
      if (draftStorageKey) {
        try {
          localStorage.setItem(draftStorageKey, detail);
        } catch {
          // abaikan quota
        }
      }
    };
    window.addEventListener("opencode-todo.composer.insert", onInsert);
    return () => window.removeEventListener("opencode-todo.composer.insert", onInsert);
  }, [draftStorageKey]);

  const processFiles = async (picked: File[]) => {
    if (picked.length === 0) return;
    setFileError(null);
    if (files.length + picked.length > MAX_FILES) {
      setFileError(`Maksimal ${MAX_FILES} lampiran.`);
      return;
    }
    const accepted: Attachment[] = [];
    for (const file of picked) {
      if (file.size > MAX_FILE_BYTES) {
        setFileError(`${file.name} lebih dari 20 MB.`);
        continue;
      }
      try {
        accepted.push({ name: file.name, uri: await readAsDataUrl(file), size: file.size });
      } catch (err: unknown) {
        setFileError(String(err));
      }
    }
    if (accepted.length > 0) setFiles((prev) => [...prev, ...accepted]);
  };

  useEffect(() => {
    processRef.current = processFiles;
  });

  useEffect(() => {
    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types ?? []).includes("Files");
    const onDragOver = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = "copy";
      setDragging(true);
    };
    const onDragLeave = (event: DragEvent) => {
      if (!event.relatedTarget) setDragging(false);
    };
    const onDrop = (event: DragEvent) => {
      if (!hasFiles(event)) return;
      event.preventDefault();
      setDragging(false);
      const dropped = Array.from(event.dataTransfer?.files ?? []);
      if (dropped.length > 0) void processRef.current(dropped);
    };
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  const addFiles = async (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);
    event.target.value = "";
    await processFiles(picked);
  };

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const submit = async () => {
    const trimmed = text.trim();
    if ((!trimmed && files.length === 0) || busy || disabled) return;
    setBusy(true);
    try {
      await onSend(
        trimmed,
        files.map((file) => ({ uri: file.uri, name: file.name })),
      );
      setText("");
      if (draftStorageKey) {
        try {
          localStorage.removeItem(draftStorageKey);
        } catch {
          // abaikan
        }
      }
      setFiles([]);
      setFileError(null);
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
    <form onSubmit={onSubmit} className="relative shrink-0 px-3 pt-2 pb-3">
      {dragging && (
        <div className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-background/70 backdrop-blur-xs">
          <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-card px-8 py-6 text-center shadow-lg">
            <PaperclipIcon className="size-6 text-primary" />
            <span className="text-sm font-medium">Lepaskan file untuk melampirkan</span>
            <span className="text-xs text-muted-foreground">
              Maks {MAX_FILES} file · {MAX_FILE_BYTES / (1024 * 1024)} MB per file
            </span>
          </div>
        </div>
      )}
      <div
        className={
          "flex flex-col gap-2 rounded-2xl border bg-background p-2 transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/20 " +
          (dragging ? "border-primary ring-3 ring-primary/20" : "")
        }
      >
        {commandMatches.length > 0 && (
          <div className="flex max-h-44 flex-col gap-0.5 overflow-y-auto rounded-lg border bg-popover p-1">
            {commandMatches.map((command) => (
              <button
                key={command.name}
                type="button"
                onClick={() => updateText(`/${command.name} `)}
                className="flex flex-col items-start rounded-md px-2 py-1.5 text-left hover:bg-muted"
              >
                <span className="font-mono text-xs">/{command.name}</span>
                {command.description && (
                  <span className="line-clamp-1 text-[11px] text-muted-foreground">
                    {command.description}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
        {(files.length > 0 || fileError) && (
          <div className="flex flex-wrap items-center gap-1.5 px-1">
            {files.map((file, index) => (
              <div
                key={`${file.name}-${index}`}
                className="relative flex items-center gap-1.5 rounded-md border bg-muted/40 p-1 pr-2"
              >
                {isImageAttachment(file) ? (
                  <img src={file.uri} alt={file.name} className="size-9 rounded object-cover" />
                ) : (
                  <span className="flex size-9 items-center justify-center rounded bg-muted">
                    <PaperclipIcon className="size-3.5 text-muted-foreground" />
                  </span>
                )}
                <span className="max-w-32 truncate text-[11px]">{file.name}</span>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  aria-label={`Hapus ${file.name}`}
                  className="absolute -top-1.5 -right-1.5 flex size-4 items-center justify-center rounded-full border bg-background text-muted-foreground hover:text-destructive"
                >
                  <XIcon className="size-2.5" />
                </button>
              </div>
            ))}
            {fileError && <span className="text-[11px] text-destructive">{fileError}</span>}
          </div>
        )}
        <div className="flex items-end gap-1.5">
          <input
            ref={inputRef}
            type="file"
            multiple
            accept="*/*"
            className="hidden"
            onChange={(event) => void addFiles(event)}
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            onClick={() => inputRef.current?.click()}
            disabled={disabled || busy}
            aria-label="Lampirkan berkas"
          >
            <PaperclipIcon />
          </Button>
          <ComposerTools
            disabled={disabled || busy}
            onImage={(name, uri) => {
              if (files.length >= MAX_FILES) {
                setFileError(`Maksimal ${MAX_FILES} lampiran.`);
                return;
              }
              setFileError(null);
              setFiles((prev) => [
                ...prev,
                { name, uri, size: Math.round(uri.length * 0.75) },
              ]);
            }}
            onText={(value) => updateText(text.trim() ? `${text.trim()} ${value}` : value)}
          />
          <Textarea
            value={text}
            onChange={(e) => updateText(e.target.value)}
            onKeyDown={onKeyDown}
            onPaste={(event) => {
              const pasted = Array.from(event.clipboardData.files ?? []);
              if (pasted.length > 0) {
                event.preventDefault();
                void processFiles(pasted);
              }
            }}
            placeholder={
              dragging
                ? "Lepaskan file untuk melampirkan…"
                : running
                  ? "Hop sedang bekerja — pesan akan masuk antrean…"
                  : placeholder
            }
            className="max-h-48 min-h-10 flex-1 resize-none border-0 bg-transparent px-1.5 py-1.5 text-sm shadow-none focus-visible:ring-0 dark:bg-transparent"
            disabled={disabled || busy}
          />
          {running && !hasContent ? (
            <Button
              type="button"
              variant="destructive"
              size="icon"
              className="rounded-full"
              onClick={onStop}
              aria-label="Hentikan"
            >
              <Spinner />
            </Button>
          ) : (
            <Button
              type="submit"
              size="icon"
              className="rounded-full"
              disabled={disabled || busy || !hasContent}
              aria-label={running ? "Antrekan pesan" : "Kirim"}
            >
              {busy ? <Spinner /> : <ArrowUpIcon />}
            </Button>
          )}
        </div>
        {toolbar && <div className="border-t pt-2">{toolbar}</div>}
      </div>
      <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] text-muted-foreground">
        <span>
          {running
            ? hasContent
              ? "Pesan baru akan masuk antrean"
              : "Hop bekerja · klik spinner untuk berhenti"
            : "Enter kirim · Shift+Enter baris baru · drag/paste lampiran"}
        </span>
        <span className="font-mono">hop</span>
      </div>
    </form>
  );
}
