import { useMemo, useState } from "react";
import { Code2Icon, EyeIcon, XIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ChatMessage } from "@/lib/invoke";
import { splitCodeBlocks } from "./format";
import { Markdown } from "./Markdown";

type Artifact = {
  kind: "html" | "svg" | "markdown";
  code: string;
};

function messageText(message: ChatMessage): string {
  return (message.parts ?? [])
    .filter((part) => part.kind === "text" && part.text)
    .map((part) => part.text)
    .join("\n");
}

export function extractArtifact(messages: ChatMessage[]): Artifact | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.role !== "assistant") continue;
    const text = messageText(message);
    if (!text.trim()) continue;
    const segments = splitCodeBlocks(text);
    for (let j = segments.length - 1; j >= 0; j -= 1) {
      const segment = segments[j];
      if (segment.type !== "code") continue;
      const lang = (segment.lang ?? "").toLowerCase();
      if (lang === "html" || lang === "htm") return { kind: "html", code: segment.content };
      if (lang === "svg") return { kind: "svg", code: segment.content };
      if (lang === "md" || lang === "markdown") {
        return { kind: "markdown", code: segment.content };
      }
    }
    const trimmed = text.trim();
    if (/^<!doctype html/i.test(trimmed) || /^<html[\s>]/i.test(trimmed)) {
      return { kind: "html", code: trimmed };
    }
  }
  return null;
}

type ArtifactPanelProps = {
  messages: ChatMessage[];
  onClose: () => void;
  className?: string;
};

export function ArtifactPanel({ messages, onClose, className }: ArtifactPanelProps) {
  const artifact = useMemo(() => extractArtifact(messages), [messages]);
  const [showCode, setShowCode] = useState(false);

  const srcDoc = artifact
    ? artifact.kind === "svg"
      ? `<!doctype html><html><body style="margin:0;display:flex;align-items:center;justify-content:center;min-height:100vh;background:#fff">${artifact.code}</body></html>`
      : artifact.code
    : "";

  return (
    <aside
      className={`${className ?? "flex"} min-h-0 w-full min-w-0 flex-1 flex-col rounded-xl bg-card ring-1 ring-foreground/10 lg:w-[420px] lg:flex-none lg:shrink-0`}
    >
      <div className="flex shrink-0 items-center gap-2 border-b px-3 py-2">
        <span className="text-xs font-medium">Artefak</span>
        {artifact && (
          <span className="rounded bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {artifact.kind}
          </span>
        )}
        <div className="ml-auto flex items-center gap-1">
          {artifact && (
            <Button
              variant="ghost"
              size="icon-sm"
              onClick={() => setShowCode((prev) => !prev)}
              title={showCode ? "Pratinjau" : "Kode"}
              aria-label="Ganti tampilan"
            >
              {showCode ? <EyeIcon /> : <Code2Icon />}
            </Button>
          )}
          <Button variant="ghost" size="icon-sm" onClick={onClose} aria-label="Tutup panel">
            <XIcon />
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        {!artifact && (
          <p className="p-4 text-sm text-muted-foreground">
            Belum ada artefak. Blok kode html, svg, atau markdown di jawaban terakhir akan muncul di
            sini.
          </p>
        )}
        {artifact && showCode && (
          <pre className="p-3 font-mono text-[11px] leading-relaxed whitespace-pre-wrap">
            {artifact.code}
          </pre>
        )}
        {artifact && !showCode && artifact.kind === "markdown" && (
          <div className="p-4">
            <Markdown text={artifact.code} />
          </div>
        )}
        {artifact && !showCode && artifact.kind !== "markdown" && (
          <iframe
            title="Pratinjau artefak"
            sandbox=""
            srcDoc={srcDoc}
            className="h-full min-h-[420px] w-full border-0 bg-white"
          />
        )}
      </div>
    </aside>
  );
}
