import { useEffect, useRef, type RefObject } from "react";
import { listen } from "@tauri-apps/api/event";

import {
  chatActive,
  chatCompact,
  chatContextUsage,
  chatForms,
  chatInbox,
  chatListSessions,
  chatMessages,
  chatPermissions,
  isTauri,
} from "@/lib/invoke";
import { notify } from "@/lib/notify";
import type { AppSettings } from "@/lib/settings";
import {
  contextPercent,
  normalizeThreshold,
  shouldAutoCompact,
  type AutoCompactMark,
} from "./autoCompact";
import { mergeLatest } from "./chatUtils";
import type { ChatState } from "./useChatState";

export function useChatLiveEffects(
  state: ChatState,
  chatRootRef: RefObject<HTMLDivElement | null>,
  settings: AppSettings,
  running: boolean,
) {
  const warnedContext = useRef<Set<string>>(new Set());
  const autoCompactMark = useRef<AutoCompactMark>(null);
  const {
    activeId,
    search,
    setMessages,
    setOlderCursor,
    setUsage,
    setSessions,
    setActiveIds,
    setInbox,
    setPermissions,
    setForms,
  } = state;

  useEffect(() => {
    if (!isTauri()) return;
    let disposed = false;
    let timer: number | undefined;
    const unlisten = listen<{ type?: string }>("hop:event", (event) => {
      if (event.payload?.type === "session.idle") {
        void notify("Sesi hop selesai", "Ada balasan baru dari hop.");
      }
      if (timer) window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (disposed) return;
        if (activeId) {
          chatMessages(activeId)
            .then((page) => {
              if (!disposed) {
                setMessages((prev) => mergeLatest(prev, page.messages));
                setOlderCursor((prev) => (prev === null ? (page.previousCursor ?? null) : prev));
              }
            })
            .catch(() => {});
          chatContextUsage(activeId)
            .then((value) => {
              if (!disposed) setUsage(value);
            })
            .catch(() => {});
        }
        chatListSessions(search)
          .then((list) => {
            if (!disposed) setSessions(list);
          })
          .catch(() => {});
        chatActive()
          .then((ids) => {
            if (!disposed) setActiveIds(ids);
          })
          .catch(() => {});
        if (activeId) {
          chatInbox(activeId)
            .then((items) => {
              if (!disposed) setInbox(items);
            })
            .catch(() => {});
          chatPermissions(activeId)
            .then((items) => {
              if (!disposed) setPermissions(items);
            })
            .catch(() => {});
          chatForms(activeId)
            .then((items) => {
              if (!disposed) setForms(items);
            })
            .catch(() => {});
        }
      }, 250);
    });
    return () => {
      disposed = true;
      if (timer) window.clearTimeout(timer);
      void unlisten.then((fn) => fn());
    };
  }, [
    activeId,
    search,
    setActiveIds,
    setForms,
    setInbox,
    setMessages,
    setOlderCursor,
    setPermissions,
    setSessions,
    setUsage,
  ]);

  useEffect(() => {
    if (!activeId || !state.usage || state.usage.limit <= 0) return;
    const percent = state.usage.estimatedTotal / state.usage.limit;
    const level = percent >= 0.95 ? "95" : percent >= 0.8 ? "80" : null;
    if (!level) return;
    const key = `${activeId}:${level}`;
    if (warnedContext.current.has(key)) return;
    warnedContext.current.add(key);
    void notify(`Konteks ${Math.round(percent * 100)}%`, "Sesi mendekati batas konteks.");
  }, [activeId, state.usage]);

  useEffect(() => {
    if (!isTauri() || !activeId) return;
    const percent = contextPercent(state.usage);
    if (
      !shouldAutoCompact({
        sessionId: activeId,
        running,
        percent,
        threshold: settings.autoCompactPercent,
        last: autoCompactMark.current,
      })
    ) {
      return;
    }
    autoCompactMark.current = { sessionId: activeId, percent };
    const threshold = normalizeThreshold(settings.autoCompactPercent);
    void chatCompact(activeId)
      .then(() => {
        void notify(
          "Konteks diringkas otomatis",
          `Konteks ${percent}% melewati ambang ${threshold}%.`,
        );
      })
      .catch(() => {});
  }, [activeId, running, settings.autoCompactPercent, state.usage]);

  useEffect(() => {
    const rootElement = chatRootRef.current;
    if (!rootElement) return undefined;
    const onPointerDown = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      if (
        !target.closest(
          '[data-slot="select-trigger"], [data-slot="dropdown-menu-trigger"], [data-slot="popover-trigger"]',
        )
      ) {
        return;
      }
      const viewport = rootElement.querySelector('[data-slot="message-scroller-viewport"]');
      if (!(viewport instanceof HTMLElement)) return;
      const reveal = () => {
        const bounds = viewport.getBoundingClientRect();
        const menus = document.querySelectorAll(
          '[role="menu"], [role="listbox"], [data-slot="select-content"], [data-slot="dropdown-menu-content"], [data-slot="popover-content"]',
        );
        for (const node of menus) {
          if (!(node instanceof HTMLElement)) continue;
          const rect = node.getBoundingClientRect();
          if (rect.height < 4) continue;
          if (rect.bottom > bounds.bottom - 8) {
            viewport.scrollBy({ top: rect.bottom - bounds.bottom + 16, behavior: "smooth" });
            return;
          }
          if (rect.top < bounds.top + 8) {
            viewport.scrollBy({ top: rect.top - bounds.top - 16, behavior: "smooth" });
            return;
          }
        }
      };
      window.setTimeout(reveal, 60);
      window.setTimeout(reveal, 160);
    };
    rootElement.addEventListener("pointerdown", onPointerDown, true);
    return () => rootElement.removeEventListener("pointerdown", onPointerDown, true);
  }, [chatRootRef]);
}
