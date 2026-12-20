import { useEffect, useState } from "react";

import { getBackgroundProcesses, isTauri } from "@/lib/invoke";

export type BackgroundProcessCounts = { shells: number; ptys: number };

export function useBackgroundProcessCount(): BackgroundProcessCounts {
  const [counts, setCounts] = useState<BackgroundProcessCounts>({ shells: 0, ptys: 0 });

  useEffect(() => {
    if (!isTauri()) return undefined;
    let stopped = false;
    const tick = async () => {
      try {
        const snapshot = await getBackgroundProcesses();
        if (!stopped) {
          setCounts({ shells: snapshot.shells.length, ptys: snapshot.ptys.length });
        }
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

  return counts;
}
