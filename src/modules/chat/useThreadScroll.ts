import { useEffect, useRef } from "react";

import type { ChatMessage } from "@/lib/invoke";

type ThreadScrollOptions = {
  messages: ChatMessage[];
  waiting: boolean;
  loading: boolean;
};

export function useThreadScroll({ messages, waiting, loading }: ThreadScrollOptions) {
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

  return { containerRef, atBottomRef };
}
