import { useState } from "react";
import {
  FileTextIcon,
  GlobeIcon,
  MessageSquareIcon,
  SearchIcon,
  TerminalIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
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
import { cn } from "@/lib/utils";

export const TOOL_LABELS: Record<string, string> = {
  execute: "Execute",
  shell: "Shell",
  read: "Read",
  write: "Write",
  edit: "Edit",
  patch: "Patch",
  fetch: "Fetch",
  websearch: "Web search",
  grep: "Grep",
  glob: "Glob",
  skill: "Skill",
  question: "Question",
  cancel: "Cancel",
  task: "Task",
};

export function ToolCallRow({ part }: { part: MessagePart }) {
  const name = part.name ?? "tool";
  const Icon =
    name === "shell" || name === "execute"
      ? TerminalIcon
      : name === "fetch"
        ? GlobeIcon
        : name === "websearch" || name === "grep" || name === "glob"
          ? SearchIcon
          : FileTextIcon;
  return (
    <div className="flex items-center gap-2 rounded-md border border-border/60 bg-muted/20 px-2 py-1 font-mono text-[11px]">
      <Icon className="size-3 shrink-0 text-muted-foreground" />
      <span className="shrink-0 font-medium text-foreground/80">{TOOL_LABELS[name] ?? name}</span>
      <span className="min-w-0 flex-1 truncate text-muted-foreground" title={part.text ?? ""}>
        {part.text ?? ""}
      </span>
      {part.status === "running" && <Spinner className="size-3 shrink-0" />}
      {part.status && (
        <span
          className={cn(
            "shrink-0 text-[10px]",
            part.status === "error" || part.status === "failed"
              ? "text-destructive"
              : part.status === "completed"
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-muted-foreground",
          )}
        >
          {part.status}
        </span>
      )}
    </div>
  );
}

export function QuestionBlock({ part }: { part: MessagePart }) {
  const [open, setOpen] = useState(true);
  let questions: { question?: string; header?: string; options?: { label?: string }[] }[] = [];
  try {
    const parsed = JSON.parse(part.input ?? "{}");
    if (Array.isArray(parsed?.questions)) questions = parsed.questions;
  } catch {
    questions = [];
  }
  return (
    <Trace>
      <TraceCollapsible open={open} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <MessageSquareIcon />
            </TraceIcon>
            <TraceTitle>Pertanyaan ke pengguna</TraceTitle>
            {questions[0]?.header && <TraceDescription>{questions[0].header}</TraceDescription>}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="w-full">
          <div className="flex flex-col gap-2">
            {questions.map((item, index) => (
              <div key={index} className="flex flex-col gap-1 rounded-md border bg-muted/20 p-2">
                <span className="text-sm">{item.question}</span>
                {item.options && item.options.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {item.options.map((option, optionIndex) => (
                      <Badge key={optionIndex} variant="outline" className="text-[10px]">
                        {option.label}
                      </Badge>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {part.output && (
              <p className="rounded-md bg-muted/30 p-2 text-xs text-muted-foreground">
                {part.output}
              </p>
            )}
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
