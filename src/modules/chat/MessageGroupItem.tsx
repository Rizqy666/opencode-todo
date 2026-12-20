import { BotIcon, UserIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageHeader,
} from "@/components/ui/message";
import { MessageScrollerItem } from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";
import type { ChatMessage } from "@/lib/invoke";
import { useAppSettings } from "@/lib/settings";
import { CompactionBlock } from "./MessagePatchParts";
import { MessageBody, PartsBody } from "./MessageBodyParts";
import { formatClock, formatDuration, formatModelLabel, formatRate } from "./format";

export type MessageGroup = {
  role: "user" | "assistant" | "compaction";
  messages: ChatMessage[];
};

type MessageGroupItemProps = {
  group: MessageGroup;
  isLastGroup: boolean;
  waiting: boolean;
};

export function MessageGroupItem({ group, isLastGroup, waiting }: MessageGroupItemProps) {
  const settings = useAppSettings();
  if (group.role === "compaction") {
    const item = group.messages[0];
    return (
      <MessageScrollerItem messageId={item.id} scrollAnchor={false}>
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
  return (
    <MessageScrollerItem messageId={last.id} scrollAnchor={false}>
      <Message align={isUser ? "end" : "start"}>
        <MessageAvatar>
          <Avatar className="size-7">
            <AvatarFallback className="bg-muted text-muted-foreground">
              {isUser ? <UserIcon className="size-3.5" /> : <BotIcon className="size-3.5" />}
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
              <PartsBody parts={group.messages.flatMap((message) => message.parts ?? [])} />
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
}
