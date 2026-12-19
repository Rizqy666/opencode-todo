import { useEffect, useRef, useState } from "react";
import {
  BotIcon,
  BrainIcon,
  FileCodeIcon,
  FileTextIcon,
  GitBranchIcon,
  GlobeIcon,
  MessageSquareIcon,
  PaperclipIcon,
  SearchIcon,
  TerminalIcon,
  UserIcon,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@/components/ui/code-block";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@/components/ui/message";
import { Skeleton } from "@/components/ui/skeleton";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceIcon,
  TraceTitle,
  TraceDescription,
} from "@/components/ui/trace";
import { useAppSettings } from "@/lib/settings";
import { cn } from "@/lib/utils";
import type { ChatMessage, MessagePart } from "@/lib/invoke";
import { Markdown } from "./Markdown";
import {
  diffFileCount,
  diffRows,
  diffToText,
  extractPatchedFiles,
  formatClock,
  formatDuration,
  formatModelLabel,
  formatRate,
  splitCodeBlocks,
  toolSummary,
} from "./format";

type MessageThreadProps = {
  messages: ChatMessage[];
  waiting: boolean;
  loading?: boolean;
  diff?: unknown;
  hasOlder?: boolean;
  loadingOlder?: boolean;
  onLoadOlder?: () => void;
};

function TextBlocks({ text }: { text: string }) {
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

function ReasoningBlock({ part }: { part: MessagePart }) {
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

const TOOL_LABELS: Record<string, string> = {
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

function ToolCallRow({ part }: { part: MessagePart }) {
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

function QuestionBlock({ part }: { part: MessagePart }) {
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

function ToolBlock({ part }: { part: MessagePart }) {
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

function PatchBlock({ part }: { part: MessagePart }) {
  const isWrite = part.name === "write";
  const path = part.text ?? "(unknown file)";
  const shortPath = path.split(/[\\/]/).slice(-3).join("/");
  const removedLines = part.input ? part.input.split("\n").length : 0;
  const addedLines = part.output ? part.output.split("\n").length : 0;
  const settings = useAppSettings();
  const rows = diffRows(part.input ?? "", part.output ?? "");
  return (
    <Trace>
      <TraceCollapsible defaultOpen={settings.codeEditBlocks === "expanded"}>
        <TraceCollapsibleTrigger>
          <TraceLine className="flex-wrap">
            <TraceIcon>
              <FileCodeIcon />
            </TraceIcon>
            <TraceTitle className="font-mono text-xs">
              {isWrite ? "Dibuat" : "Diubah"} {shortPath}
            </TraceTitle>
            {removedLines > 0 && (
              <Badge
                variant="outline"
                className="border-destructive/40 font-mono text-[10px] text-destructive"
              >
                -{removedLines}
              </Badge>
            )}
            {addedLines > 0 && (
              <Badge
                variant="outline"
                className="border-primary/40 font-mono text-[10px] text-primary"
              >
                +{addedLines}
              </Badge>
            )}
            {part.status && <TraceDescription>{part.status}</TraceDescription>}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="w-full">
          <div className="w-full overflow-hidden rounded-md border">
            <div className="grid grid-cols-2 border-b bg-muted/40 text-[10px] font-medium tracking-wide uppercase">
              <div className="px-2.5 py-1 text-destructive">
                {isWrite ? "Tidak ada (file berkas baru)" : "Dihapus"}
              </div>
              <div className="border-l px-2.5 py-1 text-primary">Ditambah</div>
            </div>
            <div className="max-h-64 overflow-auto font-mono text-[11px]">
              <div className="min-w-[480px]">
                {rows.length === 0 && (
                  <div className="p-2 text-muted-foreground">Tidak ada baris.</div>
                )}
                {rows.map((row, index) => (
                  <div key={index} className="grid grid-cols-2">
                    <div
                      className={cn(
                        "min-h-5 border-b border-border/40 px-2.5 py-0.5 whitespace-pre-wrap break-all",
                        row.kind === "removed" || row.kind === "changed"
                          ? "bg-destructive/10 text-destructive"
                          : "text-muted-foreground",
                      )}
                    >
                      {row.left ?? ""}
                    </div>
                    <div
                      className={cn(
                        "min-h-5 border-b border-l border-border/40 px-2.5 py-0.5 whitespace-pre-wrap break-all",
                        row.kind === "added" || row.kind === "changed"
                          ? "bg-primary/10 text-primary"
                          : "text-muted-foreground",
                      )}
                    >
                      {row.right ?? ""}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

function CompactionBlock({ part }: { part: MessagePart }) {
  const [open, setOpen] = useState(false);
  const status = part.status ?? "running";
  const running = status === "running";
  const failed = status === "failed";
  const reason = part.name === "manual" ? "manual" : part.name === "auto" ? "otomatis" : "";
  const title = running
    ? "Konteks sedang diringkas…"
    : failed
      ? "Pemadatan konteks gagal"
      : "Konteks diringkas";
  return (
    <Trace>
      <TraceCollapsible open={open} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine status={running ? "running" : undefined}>
            <TraceIcon>{running ? <Spinner className="size-3.5" /> : <BrainIcon />}</TraceIcon>
            <TraceTitle>{title}</TraceTitle>
            {reason && <TraceDescription>{reason}</TraceDescription>}
            {failed && part.text && (
              <TraceDescription className="max-w-[42ch] truncate">{part.text}</TraceDescription>
            )}
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="w-full">
          <div className="max-h-96 w-full overflow-y-auto pr-1">
            {part.text ? (
              <Markdown text={part.text} className="text-[12.5px] text-muted-foreground" />
            ) : (
              <p className="text-xs text-muted-foreground">
                {running ? "Menunggu ringkasan dari hop…" : "(tanpa ringkasan)"}
              </p>
            )}
          </div>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

function PartsBody({ parts }: { parts: MessagePart[] }) {
  return (
    <div className="flex flex-col gap-2.5">
      {parts.map((part, index) => {
        if (part.kind === "reasoning") return <ReasoningBlock key={index} part={part} />;
        if (part.kind === "tool") {
          if (part.name === "question") return <QuestionBlock key={index} part={part} />;
          return <ToolBlock key={index} part={part} />;
        }
        if (part.kind === "patch") return <PatchBlock key={index} part={part} />;
        if (part.kind === "compaction") return <CompactionBlock key={index} part={part} />;
        if (part.kind === "toolcall") return <ToolCallRow key={index} part={part} />;
        if (part.kind === "image" && part.output) {
          return (
            <img
              key={index}
              src={part.output}
              alt={part.text ?? "lampiran"}
              className="max-h-64 max-w-full rounded-md border object-contain"
            />
          );
        }
        if (part.kind === "file") {
          return (
            <Badge key={index} variant="secondary" className="w-fit gap-1">
              <PaperclipIcon className="size-3" />
              {part.text ?? "file"}
            </Badge>
          );
        }
        return part.text ? <TextBlocks key={index} text={part.text} /> : null;
      })}
    </div>
  );
}

function MessageBody({ message }: { message: ChatMessage }) {
  const text = (message.parts ?? [])
    .map((part) => part.text ?? "")
    .filter(Boolean)
    .join("\n\n");
  return <p className="whitespace-pre-wrap">{text || "(tanpa teks)"}</p>;
}

export function MessageThread({
  messages,
  waiting,
  loading = false,
  diff,
  hasOlder = false,
  loadingOlder = false,
  onLoadOlder,
}: MessageThreadProps) {
  const settings = useAppSettings();
  const [visibleCount, setVisibleCount] = useState(120);
  const hiddenCount = Math.max(0, messages.length - visibleCount);
  const shownMessages = hiddenCount > 0 ? messages.slice(hiddenCount) : messages;
  const containerRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);
  const lastCountRef = useRef(0);
  const firstIdRef = useRef<string | null>(null);
  const lastMessage = messages.at(-1);
  const firstMessageId = messages[0]?.id ?? null;
  const signature = `${messages.length}:${
    lastMessage?.parts
      ?.map((part) => `${part.text?.length ?? 0}/${part.output?.length ?? 0}`)
      .join(",") ?? ""
  }`;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return undefined;
    const viewport = container.querySelector('[data-slot="message-scroller-viewport"]');
    if (!(viewport instanceof HTMLElement)) return undefined;
    const onClick = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        !target.closest(
          '[data-slot="trace-collapsible-trigger"], [data-slot="collapsible-trigger"]',
        )
      ) {
        return;
      }
      const before = viewport.scrollTop;
      const content = target
        .closest('[data-slot="trace-collapsible"]')
        ?.querySelector('[data-slot="trace-collapsible-content"]');
      window.setTimeout(() => {
        if (content instanceof HTMLElement) {
          const rect = content.getBoundingClientRect();
          if (rect.height > 4) {
            const bounds = viewport.getBoundingClientRect();
            const overflowBottom = rect.bottom - (bounds.bottom - 16);
            if (overflowBottom > 0) {
              viewport.scrollBy({ top: overflowBottom, behavior: "smooth" });
              return;
            }
            if (rect.top >= bounds.top + 8) {
              return;
            }
          }
        }
        if (before > 120 && viewport.scrollTop < before - 120) {
          viewport.scrollTop = before;
        }
      }, 360);
    };
    container.addEventListener("click", onClick);
    return () => container.removeEventListener("click", onClick);
  }, [loading, messages.length]);

  useEffect(() => {
    const viewport = containerRef.current?.querySelector('[data-slot="message-scroller-viewport"]');
    if (!(viewport instanceof HTMLElement)) return undefined;
    const previousCount = lastCountRef.current;
    const increased = messages.length > previousCount;
    const firstId = firstMessageId;
    const prepended =
      previousCount > 0 &&
      increased &&
      firstIdRef.current !== null &&
      firstId !== firstIdRef.current;
    lastCountRef.current = messages.length;
    firstIdRef.current = firstId;
    if (prepended) return undefined;
    if (!increased && !atBottomRef.current) return undefined;
    const behavior: ScrollBehavior = increased ? "smooth" : "auto";
    const timer = window.setTimeout(() => {
      viewport.scrollTo({ top: viewport.scrollHeight, behavior });
    }, 40);
    const settle = increased
      ? window.setTimeout(() => {
          if (atBottomRef.current) {
            viewport.scrollTop = viewport.scrollHeight;
          }
        }, 260)
      : undefined;
    return () => {
      window.clearTimeout(timer);
      if (settle) window.clearTimeout(settle);
    };
  }, [signature, waiting, loading, messages.length, firstMessageId]);

  if (loading) {
    return (
      <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-hidden px-4 py-5">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className={`flex gap-2 ${row % 2 === 0 ? "justify-start" : "justify-end"}`}
          >
            <div className="flex w-full max-w-[75%] flex-col gap-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        ))}
      </div>
    );
  }
  if (messages.length === 0) {
    return (
      <Empty className="m-auto border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <MessageSquareIcon />
          </EmptyMedia>
          <EmptyTitle>Sesi kosong</EmptyTitle>
          <EmptyDescription>Kirim pesan pertama lewat kotak di bawah.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  const groups = shownMessages.reduce<
    { role: "user" | "assistant" | "compaction"; messages: ChatMessage[] }[]
  >((acc, message) => {
    const role =
      message.role === "user" ? "user" : message.role === "compaction" ? "compaction" : "assistant";
    const last = acc.at(-1);
    if (role === "assistant" && last?.role === "assistant") {
      last.messages.push(message);
    } else {
      acc.push({ role, messages: [message] });
    }
    return acc;
  }, []);

  return (
    <div ref={containerRef} className="flex min-h-0 flex-1 flex-col">
      <MessageScrollerProvider autoScroll={false}>
        <MessageScroller className="min-h-0 flex-1">
          <MessageScrollerViewport
            onScroll={(event) => {
              const el = event.currentTarget;
              atBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
            }}
          >
            <MessageScrollerContent className="px-4 py-5" aria-live="polite" role="log">
              {(hiddenCount > 0 || hasOlder) && (
                <MessageScrollerItem messageId="load-older" scrollAnchor={false}>
                  <div className="flex flex-wrap justify-center gap-2">
                    {hiddenCount > 0 && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setVisibleCount((count) => count + 120)}
                      >
                        Tampilkan {hiddenCount} pesan sebelumnya
                      </Button>
                    )}
                    {hasOlder && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={loadingOlder}
                        onClick={onLoadOlder}
                      >
                        {loadingOlder && <Spinner className="size-3" />}
                        Muat pesan lama
                      </Button>
                    )}
                  </div>
                </MessageScrollerItem>
              )}
              {groups.map((group, groupIndex) => {
                if (group.role === "compaction") {
                  const item = group.messages[0];
                  return (
                    <MessageScrollerItem key={item.id} messageId={item.id} scrollAnchor={false}>
                      <div className="px-1 py-1">
                        <CompactionBlock
                          part={
                            item.parts.find((part) => part.kind === "compaction") ?? {
                              kind: "compaction",
                              text: null,
                              name: null,
                              status: item.durationMs === null ? "running" : "completed",
                              input: null,
                              output: null,
                              durationMs: null,
                            }
                          }
                        />
                      </div>
                    </MessageScrollerItem>
                  );
                }
                const isUser = group.role === "user";
                const first = group.messages[0];
                const last = group.messages[group.messages.length - 1];
                const isLastGroup = groupIndex === groups.length - 1;
                return (
                  <MessageScrollerItem key={first.id} messageId={last.id} scrollAnchor={false}>
                    <Message align={isUser ? "end" : "start"}>
                      <MessageAvatar>
                        <Avatar className="size-7">
                          <AvatarFallback className="bg-muted text-muted-foreground">
                            {isUser ? (
                              <UserIcon className="size-3.5" />
                            ) : (
                              <BotIcon className="size-3.5" />
                            )}
                          </AvatarFallback>
                        </Avatar>
                      </MessageAvatar>
                      <MessageContent>
                        {isUser ? (
                          <>
                            <MessageHeader className="justify-end px-3">
                              {settings.username || "Kamu"}
                            </MessageHeader>
                            <Bubble variant="secondary" align="end">
                              <BubbleContent>
                                <MessageBody message={first} />
                              </BubbleContent>
                            </Bubble>
                            <MessageFooter>
                              <span>{formatClock(first.createdAt)}</span>
                              {isLastGroup && waiting && (
                                <span className="ml-2 inline-flex items-center gap-1.5">
                                  <Spinner className="size-3" />
                                  Menunggu jawaban…
                                </span>
                              )}
                            </MessageFooter>
                          </>
                        ) : (
                          <div className="flex w-full min-w-0 flex-col gap-2 rounded-xl border border-border/80 bg-muted/20 px-3 py-2.5">
                            <div className="flex items-center gap-1.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                              <BotIcon className="size-3" />
                              Agent
                            </div>
                            <PartsBody
                              parts={group.messages.flatMap((message) => message.parts ?? [])}
                            />
                            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground">
                              <span className="min-w-0 flex-1 truncate">
                                {[
                                  last.agent,
                                  formatModelLabel(last.modelProvider, last.modelId),
                                  formatDuration(last.durationMs),
                                  settings.showTokenThroughput
                                    ? formatRate(last.tokensOutput, last.durationMs)
                                    : "",
                                ]
                                  .filter(Boolean)
                                  .join(" · ")}
                              </span>
                              <span className="shrink-0">{formatClock(last.createdAt)}</span>
                              {isLastGroup && waiting && (
                                <span className="inline-flex shrink-0 items-center gap-1.5">
                                  <Spinner className="size-3" />
                                  Menunggu jawaban…
                                </span>
                              )}
                            </div>
                          </div>
                        )}
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                );
              })}
              {diffFileCount(diff) > 0 && (
                <MessageScrollerItem messageId="diff" scrollAnchor={false}>
                  <Trace>
                    <TraceCollapsible>
                      <TraceCollapsibleTrigger>
                        <TraceLine>
                          <TraceIcon>
                            <GitBranchIcon />
                          </TraceIcon>
                          <TraceTitle>Perubahan</TraceTitle>
                          <TraceDescription>{diffFileCount(diff)} file</TraceDescription>
                        </TraceLine>
                      </TraceCollapsibleTrigger>
                      <TraceCollapsibleContent>
                        <CodeBlock size="sm">
                          <CodeBlockHeader>
                            <CodeBlockTitle>diff</CodeBlockTitle>
                          </CodeBlockHeader>
                          <CodeBlockContent className="max-h-64">
                            {diffToText(diff)}
                          </CodeBlockContent>
                        </CodeBlock>
                      </TraceCollapsibleContent>
                    </TraceCollapsible>
                  </Trace>
                </MessageScrollerItem>
              )}
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  );
}
