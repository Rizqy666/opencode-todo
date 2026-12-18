import { BotIcon, BrainIcon, MessageSquareIcon, TerminalIcon, UserIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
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
import { Message, MessageAvatar, MessageContent, MessageFooter } from "@/components/ui/message";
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
import type { ChatMessage, MessagePart } from "@/lib/invoke";
import { formatClock, splitCodeBlocks } from "./format";

type MessageThreadProps = {
  messages: ChatMessage[];
  waiting: boolean;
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
          segment.content.trim() !== "" && (
            <p key={index} className="whitespace-pre-wrap">
              {segment.content}
            </p>
          )
        ),
      )}
    </div>
  );
}

function ReasoningBlock({ part }: { part: MessagePart }) {
  return (
    <Trace>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine>
            <TraceIcon>
              <BrainIcon />
            </TraceIcon>
            <TraceTitle>Thought</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <p className="text-xs whitespace-pre-wrap">{part.text}</p>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}

function ToolBlock({ part }: { part: MessagePart }) {
  return (
    <Trace>
      <TraceCollapsible>
        <TraceCollapsibleTrigger>
          <TraceLine
            status={
              part.status === "error" ? "error" : part.status === "running" ? "running" : undefined
            }
          >
            <TraceIcon>
              <TerminalIcon />
            </TraceIcon>
            <TraceTitle>{part.name ?? "tool"}</TraceTitle>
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
    </Trace>
  );
}

function MessageBody({ message }: { message: ChatMessage }) {
  const parts = message.parts ?? [];
  if (message.role === "user") {
    const text = parts
      .map((part) => part.text ?? "")
      .filter(Boolean)
      .join("\n\n");
    return <p className="whitespace-pre-wrap">{text || "(tanpa teks)"}</p>;
  }
  return (
    <div className="flex flex-col gap-2.5">
      {parts.map((part, index) => {
        if (part.kind === "reasoning") return <ReasoningBlock key={index} part={part} />;
        if (part.kind === "tool") return <ToolBlock key={index} part={part} />;
        return part.text ? <TextBlocks key={index} text={part.text} /> : null;
      })}
    </div>
  );
}

export function MessageThread({ messages, waiting }: MessageThreadProps) {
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

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller className="min-h-0 flex-1">
        <MessageScrollerViewport>
          <MessageScrollerContent className="px-4 py-5">
            {messages.map((message, index) => {
              const isUser = message.role === "user";
              const isLast = index === messages.length - 1;
              return (
                <MessageScrollerItem key={message.id} messageId={message.id} scrollAnchor={isUser}>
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
                      <Bubble
                        variant={isUser ? "secondary" : "ghost"}
                        align={isUser ? "end" : "start"}
                      >
                        <BubbleContent>
                          <MessageBody message={message} />
                        </BubbleContent>
                      </Bubble>
                      <MessageFooter>
                        <span>{formatClock(message.createdAt)}</span>
                        {isLast && waiting && (
                          <span className="ml-2 inline-flex items-center gap-1.5">
                            <Spinner className="size-3" />
                            Menunggu jawaban…
                          </span>
                        )}
                      </MessageFooter>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
              );
            })}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton />
      </MessageScroller>
    </MessageScrollerProvider>
  );
}
