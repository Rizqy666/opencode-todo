import { FileCodeIcon, TerminalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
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
import { extractPatchedFiles, formatDuration, toolSummary } from "./format";
import { TOOL_LABELS } from "./MessageToolRow";

export function ToolBlock({ part }: { part: MessagePart }) {
  const settings = useAppSettings();
  const patched = extractPatchedFiles(part.output);
  const defaultOpen =
    part.name === "execute"
      ? settings.terminalBlocks === "expanded"
      : settings.mcpToolBlocks === "expanded";
  const preview =
    part.output
      ?.split("\n")
      .map((line) => line.trim())
      .find((line) => line !== "") ?? "";
  const summary = toolSummary(part.input ?? "");
  return (
    <Trace>
      <TraceCollapsible defaultOpen={defaultOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine
            status={
              part.status === "error" ? "error" : part.status === "running" ? "running" : undefined
            }
          >
            <TraceIcon>
              <TerminalIcon />
            </TraceIcon>
            <TraceTitle>{TOOL_LABELS[part.name ?? ""] ?? part.name ?? "tool"}</TraceTitle>
            {summary && (
              <TraceDescription className="max-w-[40ch] truncate">{summary}</TraceDescription>
            )}
            {!defaultOpen && part.status === "completed" && preview && (
              <TraceDescription className="hidden max-w-[32ch] truncate font-mono text-[10px] sm:inline">
                · {preview}
              </TraceDescription>
            )}
            {part.durationMs !== null && (
              <TraceDescription>{formatDuration(part.durationMs)}</TraceDescription>
            )}
            {part.status && <TraceDescription>{part.status}</TraceDescription>}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <div className="flex flex-col gap-2">
            {part.input && (
              <CodeBlock size="sm">
                <CodeBlockHeader>
                  <CodeBlockTitle>input</CodeBlockTitle>
                </CodeBlockHeader>
                <CodeBlockContent>{part.input}</CodeBlockContent>
              </CodeBlock>
            )}
            {part.output && (
              <CodeBlock size="sm">
                <CodeBlockHeader>
                  <CodeBlockTitle>output</CodeBlockTitle>
                </CodeBlockHeader>
                <CodeBlockContent>{part.output}</CodeBlockContent>
              </CodeBlock>
            )}
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
      {patched.length > 0 && (
        <>
          <TraceLine>
            <TraceIcon>
              <FileCodeIcon />
            </TraceIcon>
            <TraceTitle>Patched</TraceTitle>
            <TraceDescription>{patched.length} file</TraceDescription>
          </TraceLine>
          <div className="flex flex-wrap gap-1.5">
            {patched.map((file) => (
              <Badge key={file} variant="secondary" className="font-mono text-[10px]">
                {file}
              </Badge>
            ))}
          </div>
          <CodeBlock size="sm">
            <CodeBlockHeader>
              <CodeBlockTitle>patch</CodeBlockTitle>
            </CodeBlockHeader>
            <CodeBlockContent className="max-h-64">{part.output}</CodeBlockContent>
          </CodeBlock>
        </>
      )}
    </Trace>
  );
}
