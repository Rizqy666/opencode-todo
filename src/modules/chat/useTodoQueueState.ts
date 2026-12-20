import { useEffect, useState } from "react";
import { listen } from "@tauri-apps/api/event";

import { isTauri, todoList, todoQueueStatus } from "@/lib/invoke";

export type TodoQueueState = {
  running: boolean;
  paused: boolean;
  pendingCount: number;
  currentTitle: string;
};

const EMPTY: TodoQueueState = { running: false, paused: false, pendingCount: 0, currentTitle: "" };

export function useTodoQueueState(): TodoQueueState {
  const [state, setState] = useState<TodoQueueState>(EMPTY);

  useEffect(() => {
    if (!isTauri()) return undefined;
    let stopped = false;
    const tick = async () => {
      try {
        const [todos, queue] = await Promise.all([todoList(), todoQueueStatus()]);
        if (stopped) return;
        const pending = todos.filter((todo) => todo.status === "pending").length;
        const current = todos.find((todo) => todo.id === queue.current);
        setState({
          running: queue.running,
          paused: queue.paused,
          pendingCount: pending,
          currentTitle: current?.title ?? (queue.running ? "menjalankan tugas" : ""),
        });
      } catch {
        // abaikan error sementara
      }
    };
    const initial = window.setTimeout(() => void tick(), 0);
    const timer = window.setInterval(() => void tick(), 2500);
    const unlisten = listen("todo:changed", () => void tick());
    return () => {
      stopped = true;
      window.clearTimeout(initial);
      window.clearInterval(timer);
      void unlisten.then((fn) => fn());
    };
  }, []);

  return state;
}
