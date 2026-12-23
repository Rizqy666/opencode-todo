import { useEffect } from "react";
import { listen } from "@tauri-apps/api/event";

import { isTauri, todoList, todoQueueStart, todoQueueStatus } from "@/lib/invoke";

export const TODO_AUTO_PAUSED_KEY = "opencode-todo.todo.autoPaused";

export function useTodoAutoRunner(enabled = true) {
  useEffect(() => {
    if (!isTauri() || !enabled) return undefined;
    let stopped = false;
    let starting = false;
    const check = async () => {
      if (stopped || starting) return;
      if (localStorage.getItem(TODO_AUTO_PAUSED_KEY) === "1") return;
      try {
        const [todos, queue] = await Promise.all([todoList(), todoQueueStatus()]);
        if (stopped) return;
        const hasPending = todos.some((todo) => todo.status === "pending");
        if (hasPending && !queue.running && !queue.paused) {
          starting = true;
          await todoQueueStart().catch(() => null);
          starting = false;
        }
      } catch {
        // coba lagi pada cek berikutnya
      }
    };
    const initial = window.setTimeout(() => void check(), 1500);
    const timer = window.setInterval(() => void check(), 3000);
    const unlisten = listen("todo:changed", () => void check());
    return () => {
      stopped = true;
      window.clearTimeout(initial);
      window.clearInterval(timer);
      void unlisten.then((fn) => fn());
    };
  }, [enabled]);
}
