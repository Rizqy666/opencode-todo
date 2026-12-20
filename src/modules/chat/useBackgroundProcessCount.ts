import { useEffect, useState } from "react";

import { getBackgroundProcesses, isTauri } from "@/lib/invoke";

export function useBackgroundProcessCount(): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!isTauri()) return undefined;
    let stopped = false;
    const tick = async () => {
      try {
        const snapshot = await getBackgroundProcesses();
        if (!stopped) setCount(snapshot.shells.length + snapshot.ptys.length);
      } catch {
        // abaikan error sementara
      }
    };
    void tick();
    const timer = window.setInterval(() => void tick(), 2000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, []);

  return count;
}
