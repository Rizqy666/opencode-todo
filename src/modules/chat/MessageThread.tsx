import { MessageSquareIcon } from "lucide-react";

import { Bubble, BubbleContent } from "@/components/ui/bubble";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Message, MessageContent, MessageFooter } from "@/components/ui/message";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { Spinner } from "@/components/ui/spinner";
import type { ChatMessage } from "@/lib/invoke";
import { formatClock } from "./format";

type MessageThreadProps = {
  messages: ChatMessage[];
  waiting: boolean;
};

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
                    <MessageContent>
                      <Bubble
                        variant={isUser ? "default" : "muted"}
                        align={isUser ? "end" : "start"}
                      >
                        <BubbleContent>
                          <p className="whitespace-pre-wrap">{message.text || "(tanpa teks)"}</p>
                        </BubbleContent>
                      </Bubble>
                      <MessageFooter>
                        {formatClock(message.createdAt)}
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
