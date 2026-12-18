import { useEffect, useState } from "react";

import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { chatDiff } from "@/lib/invoke";

type DiffDialogProps = {
  open: boolean;
  sessionId: string | null;
  directory?: string | null;
  onClose: () => void;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function DiffDialog({ open, sessionId, directory, onClose }: DiffDialogProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<unknown>(null);

  useEffect(() => {
    if (!open || !sessionId) return;
    let stopped = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      setData(null);
      chatDiff(sessionId, directory)
        .then((value) => {
          if (!stopped) {
            setData(value);
            setError(null);
          }
        })
        .catch((err: unknown) => {
          if (!stopped) setError(String(err));
        })
        .finally(() => {
          if (!stopped) setLoading(false);
        });
    }, 0);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [open, sessionId, directory]);

  const isEmptyArray = Array.isArray(data) && data.length === 0;
  const text =
    data === null
      ? ""
      : Array.isArray(data)
        ? data
            .map((item) =>
              isRecord(item) && typeof item.patch === "string"
                ? `# ${String(item.path ?? item.file ?? "")}\n${item.patch}`
                : JSON.stringify(item, null, 2),
            )
            .join("\n\n")
        : JSON.stringify(data, null, 2);

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>Perubahan</DialogTitle>
          <DialogDescription>Diff git untuk sesi ini.</DialogDescription>
        </DialogHeader>
        {loading && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Spinner />
            Memuat diff…
          </div>
        )}
        {error && <p className="text-sm text-destructive">{error}</p>}
        {!loading && !error && isEmptyArray && (
          <Empty className="border border-dashed">
            <EmptyHeader>
              <EmptyTitle>Tidak ada perubahan</EmptyTitle>
              <EmptyDescription>
                Working tree ruang kerja ini bersih atau belum ada berkas yang diubah di sesi ini.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        )}
        {!loading && !error && !isEmptyArray && text && (
          <CodeBlock size="sm">
            <CodeBlockHeader>
              <CodeBlockTitle>diff</CodeBlockTitle>
            </CodeBlockHeader>
            <CodeBlockContent className="max-h-[60vh]">{text}</CodeBlockContent>
          </CodeBlock>
        )}
      </DialogContent>
    </Dialog>
  );
}
