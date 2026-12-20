import { useEffect, useRef } from "react";
import { listen } from "@tauri-apps/api/event";

import {
  chatActive,
  chatAgents,
  chatBranch,
  chatCommands,
  chatContextUsage,
  chatDiff,
  chatForms,
  chatInbox,
  chatListSessions,
  chatMessages,
  chatModels,
  chatPermissions,
  chatSearchMessages,
  extensionsBundles,
  isTauri,
  workshopList,
  type ChatSession,
  type FormInfo,
  type PermissionRequest,
} from "@/lib/invoke";
import { LAST_SESSION_KEY, mergeLatest, POLL_MS, RESUME_WINDOW_MS } from "./chatUtils";
import type { ChatState } from "./useChatState";

export function useChatDataEffects(
  state: ChatState,
  active: ChatSession | null,
  running: boolean,
) {
  const {
    activeId,
    setActiveId,
    search,
    setSessions,
    setAgents,
    setAgent,
    setCommands,
    setWorkshops,
    setBundles,
    setModels,
    setMessageHits,
    setLoadingSessions,
    setRecentSessionId,
    setError,
    setMessages,
    setOlderCursor,
    setMessagesLoading,
    setActiveIds,
    setInbox,
    setPermissions,
    setForms,
    setUsage,
    setBranch,
    setDiff,
    sessions,
    messages,
    loadingSessions,
  } = state;
  const didAutoOpen = useRef(false);

  useEffect(() => {
    if (!isTauri()) return;
    const timer = window.setTimeout(() => {
      chatAgents()
        .then((list) => {
          const usable = list.filter((a) => !a.hidden && a.mode !== "subagent");
          setAgents(usable);
          if (!usable.some((a) => a.id === "build") && usable[0]) setAgent(usable[0].id);
        })
        .catch((err: unknown) => setError(String(err)));
      chatCommands()
        .then(setCommands)
        .catch(() => {});
      workshopList()
        .then(setWorkshops)
        .catch(() => {});
      extensionsBundles()
        .then(setBundles)
        .catch(() => {});
      chatModels()
        .then((list) => setModels(list.filter((model) => model.enabled)))
        .catch(() => {});
    }, 0);
    return () => window.clearTimeout(timer);
  }, [setAgents, setAgent, setBundles, setCommands, setError, setModels, setWorkshops]);

  useEffect(() => {
    if (!isTauri()) return;
    const timer = window.setTimeout(() => {
      setLoadingSessions(true);
      chatListSessions(search)
        .then((list) => {
          setSessions(list);
          const now = Date.now();
          const recent = list
            .filter((session) => now - session.updatedAt <= RESUME_WINDOW_MS)
            .sort((a, b) => b.updatedAt - a.updatedAt)[0];
          setRecentSessionId(recent?.id ?? null);
          setError(null);
        })
        .catch((err: unknown) => setError(String(err)))
        .finally(() => setLoadingSessions(false));
    }, 250);
    return () => window.clearTimeout(timer);
  }, [search, setError, setLoadingSessions, setRecentSessionId, setSessions]);

  useEffect(() => {
    if (!isTauri()) return;
    const query = search.trim();
    if (query.length < 2) {
      setMessageHits([]);
      return;
    }
    let stopped = false;
    const timer = window.setTimeout(() => {
      chatSearchMessages(query, 20)
        .then((hits) => {
          if (!stopped) setMessageHits(hits);
        })
        .catch(() => {
          if (!stopped) setMessageHits([]);
        });
    }, 300);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [search, setMessageHits]);

  useEffect(() => {
    if (!isTauri() || !activeId) return;
    let stopped = false;
    const tick = async () => {
      try {
        const [page, activeIds, queue, pending, pendingForms] = await Promise.all([
          chatMessages(activeId),
          chatActive(),
          chatInbox(activeId),
          chatPermissions(activeId).catch(() => [] as PermissionRequest[]),
          chatForms(activeId).catch(() => [] as FormInfo[]),
        ]);
        if (stopped) return;
        setMessages((prev) => mergeLatest(prev, page.messages));
        setOlderCursor((prev) => (prev === null ? (page.previousCursor ?? null) : prev));
        setMessagesLoading(false);
        setActiveIds(activeIds);
        setInbox(queue);
        setPermissions(pending);
        setForms(pendingForms);
        const nextUsage = await chatContextUsage(activeId).catch(() => null);
        if (!stopped && nextUsage) setUsage(nextUsage);
        setError(null);
      } catch (err: unknown) {
        if (!stopped) setError(String(err));
      }
    };
    const initial = window.setTimeout(() => void tick(), 0);
    const interval = window.setInterval(() => void tick(), POLL_MS);
    return () => {
      stopped = true;
      window.clearTimeout(initial);
      window.clearInterval(interval);
    };
  }, [
    activeId,
    setActiveIds,
    setError,
    setForms,
    setInbox,
    setMessages,
    setMessagesLoading,
    setOlderCursor,
    setPermissions,
    setUsage,
  ]);

  useEffect(() => {
    if (didAutoOpen.current || loadingSessions || activeId) return;
    didAutoOpen.current = true;
    const timer = window.setTimeout(() => {
      const now = Date.now();
      const pinned = sessions
        .filter((session) => session.pinned)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
      const storedId = localStorage.getItem(LAST_SESSION_KEY);
      const stored = storedId ? sessions.find((session) => session.id === storedId) : undefined;
      const storedRecent =
        stored && now - stored.updatedAt <= RESUME_WINDOW_MS ? stored : undefined;
      const latestRecent = sessions
        .filter((session) => now - session.updatedAt <= RESUME_WINDOW_MS)
        .sort((a, b) => b.updatedAt - a.updatedAt)[0];
      const target = pinned ?? storedRecent ?? latestRecent;
      if (target) {
        setActiveId(target.id);
        localStorage.setItem(LAST_SESSION_KEY, target.id);
        setMessagesLoading(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [sessions, loadingSessions, activeId, setActiveId, setMessagesLoading]);

  useEffect(() => {
    let stopped = false;
    const timer = window.setTimeout(() => {
      if (!isTauri() || !active?.directory) {
        setBranch("");
        return;
      }
      chatBranch(active.directory ?? "")
        .then((value) => {
          if (!stopped) setBranch(value);
        })
        .catch(() => {});
    }, 0);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [active?.directory, setBranch]);

  useEffect(() => {
    if (!isTauri() || !activeId || running) return;
    let stopped = false;
    const timer = window.setTimeout(() => {
      chatDiff(activeId)
        .then((value) => {
          if (!stopped) setDiff(value);
        })
        .catch(() => {});
    }, 400);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [activeId, messages, running, setDiff]);

  useEffect(() => {
    const apply = () => {
      const id = localStorage.getItem("opencode-todo.chat.pendingSession");
      if (!id) return;
      localStorage.removeItem("opencode-todo.chat.pendingSession");
      setActiveId(id);
      setMessages([]);
      setUsage(null);
      setError(null);
      chatListSessions(search)
        .then(setSessions)
        .catch(() => {});
    };
    apply();
    window.addEventListener("opencode-todo.open-session", apply);
    return () => window.removeEventListener("opencode-todo.open-session", apply);
  }, [search, setActiveId, setError, setMessages, setSessions, setUsage]);

  useEffect(() => {
    if (!isTauri()) return undefined;
    let stopped = false;
    const refresh = () => {
      chatListSessions(search)
        .then((list) => {
          if (!stopped) setSessions(list);
        })
        .catch(() => {});
      chatActive()
        .then((ids) => {
          if (!stopped) setActiveIds(ids);
        })
        .catch(() => {});
    };
    const unlisten = listen("todo:changed", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      stopped = true;
      void unlisten.then((fn) => fn());
      window.removeEventListener("focus", refresh);
    };
  }, [search, setActiveIds, setSessions]);
}
