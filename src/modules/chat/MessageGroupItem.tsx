import { useState } from "react";
import { BotIcon, PencilIcon, RotateCcwIcon, UserIcon } from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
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
import { messageText } from "./chatUtils";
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
  onEdit?: (messageId: string, text: string) => void;
  onReplay?: (messageId: string) => void;
};

export function MessageGroupItem({
  group,
  isLastGroup,
  waiting,
  onEdit,
  onReplay,
}: MessageGroupItemProps) {
  const settings = useAppSettings();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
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
  const startEdit = () => {
    setDraft(messageText(first));
    setEditing(true);
  };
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
              {editing ? (
                <div className="flex w-full max-w-md flex-col gap-1.5 rounded-xl border border-border/80 bg-background p-2">
                  <textarea
                    autoFocus
                    value={draft}
                    onChange={(event) => setDraft(event.target.value)}
                    className="min-h-20 w-full resize-y rounded-md border border-border/60 bg-background px-2 py-1.5 text-sm outline-none focus:border-ring"
                  />
                  <div className="flex justify-end gap-1.5">
                    <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                      Batal
                    </Button>
                    <Button
                      size="sm"
                      disabled={!draft.trim() || waiting}
                      onClick={() => {
                        const text = draft.trim();
                        if (!text) return;
                        setEditing(false);
                        onEdit?.(first.id, text);
                      }}
                    >
                      Simpan &amp; kirim ulang
                    </Button>
                  </div>
                </div>
              ) : (
                <Bubble variant="secondary" align="end">
                  <BubbleContent>
                    <MessageBody message={first} />
                  </BubbleContent>
                </Bubble>
              )}
              <MessageFooter>
                <span>{formatClock(first.createdAt)}</span>
                {!editing && onEdit && (
                  <button
                    type="button"
                    disabled={waiting}
                    onClick={startEdit}
                    className="ml-2 inline-flex items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground disabled:opacity-40"
                    title="Edit pesan ini lalu kirim ulang"
                  >
                    <PencilIcon className="size-3" />
                    Edit
                  </button>
                )}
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
                {onReplay && (
                  <button
                    type="button"
                    disabled={waiting}
                    onClick={() => onReplay(first.id)}
                    className="inline-flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground hover:text-foreground disabled:opacity-40"
                    title="Batalkan jawaban ini lalu tanya ulang pertanyaan terakhir"
                  >
                    <RotateCcwIcon className="size-3" />
                    Ulangi
                  </button>
                )}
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
