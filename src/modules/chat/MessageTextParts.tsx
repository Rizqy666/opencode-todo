import { useState } from "react";
import { BrainIcon } from "lucide-react";

import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@/components/ui/trace";
import type { MessagePart } from "@/lib/invoke";
import { useAppSettings } from "@/lib/settings";
import { Markdown } from "./Markdown";
import { formatDuration, splitCodeBlocks } from "./format";

export function TextBlocks({ text }: { text: string }) {
  const segments = splitCodeBlocks(text);
  return (
    <div className="flex flex-col gap-2">
      {segments.map((segment, index) =>
        segment.type === "code" ? (
          <CodeBlock key={index} size="sm">
            <CodeBlockHeader>
              <CodeBlockTitle>{segment.lang ?? "text"}</CodeBlockTitle>
            </CodeBlockHeader>
            <CodeBlockContent>{segment.content.trimEnd()}</CodeBlockContent>
          </CodeBlock>
        ) : (
          segment.content.trim() !== "" && <Markdown key={index} text={segment.content.trim()} />
        ),
      )}
    </div>
  );
}

export function ReasoningBlock({ part }: { part: MessagePart }) {
  const settings = useAppSettings();
  const [open, setOpen] = useState(settings.reasoningBlocks === "expanded");
  const text = part.text ?? "";
  const firstLine = text.split("\n").find((line) => line.trim() !== "") ?? "";
  return (
    <Trace>
      <TraceCollapsible open={open} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine status={part.durationMs === null ? "running" : undefined}>
            <TraceIcon>
              <BrainIcon />
            </TraceIcon>
            <TraceTitle>{part.durationMs === null ? "Thinking…" : "Thinking"}</TraceTitle>
            {part.durationMs !== null && (
              <TraceDescription>{formatDuration(part.durationMs)}</TraceDescription>
            )}
            {!open && settings.reasoningBlocks === "preview" && firstLine && (
              <TraceDescription className="max-w-[38ch] truncate">{firstLine}</TraceDescription>
            )}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="w-full">
          <div className="max-h-80 w-full overflow-y-auto pr-1">
            <Markdown text={text || "(kosong)"} className="text-[12.5px] text-muted-foreground" />
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
