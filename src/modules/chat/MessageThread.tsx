import { useState } from "react";
import { MessageSquareIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { ChatMessage } from "@/lib/invoke";
import { DiffTraceItem } from "./DiffTraceItem";
import { MessageGroupItem, type MessageGroup } from "./MessageGroupItem";
import { useThreadScroll } from "./useThreadScroll";

type MessageThreadProps = {
  messages: ChatMessage[];
  waiting: boolean;
  loading?: boolean;
  diff?: unknown;
  hasOlder?: boolean;
  loadingOlder?: boolean;
  onLoadOlder?: () => void;
  onEditMessage?: (messageId: string, text: string) => void;
  onReplayMessage?: (messageId: string) => void;
};

export function MessageThread({
  messages,
  waiting,
  loading = false,
  diff,
  hasOlder = false,
  loadingOlder = false,
  onLoadOlder,
  onEditMessage,
  onReplayMessage,
}: MessageThreadProps) {
  const [visibleCount, setVisibleCount] = useState(120);
  const hiddenCount = Math.max(0, messages.length - visibleCount);
  const shownMessages = hiddenCount > 0 ? messages.slice(hiddenCount) : messages;
  const { containerRef, atBottomRef } = useThreadScroll({ messages, waiting, loading });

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

  const groups = shownMessages.reduce<MessageGroup[]>((acc, message) => {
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
              {groups.map((group, groupIndex) => (
                <MessageGroupItem
                  key={group.messages[0].id}
                  group={group}
                  isLastGroup={groupIndex === groups.length - 1}
                  waiting={waiting}
                  onEdit={onEditMessage}
                  onReplay={onReplayMessage}
                />
              ))}
              <DiffTraceItem diff={diff} />
            </MessageScrollerContent>
          </MessageScrollerViewport>
          <MessageScrollerButton />
        </MessageScroller>
      </MessageScrollerProvider>
    </div>
  );
}