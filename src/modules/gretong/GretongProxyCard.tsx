import { useCallback, useEffect, useState } from "react";
import { GlobeIcon, PlusIcon, RefreshCwIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  gretongDoctor,
  gretongProxyAdd,
  gretongProxyRemove,
  gretongProxyState,
  gretongProxyUse,
  type ProxyState,
} from "@/lib/invoke";

function doctorHealth(text: string) {
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.startsWith("proxies:"));
  return lines.join(" · ");
}

export function GretongProxyCard() {
  const [state, setState] = useState<ProxyState | null>(null);
  const [health, setHealth] = useState("");
  const [pool, setPool] = useState("");
  const [proxy, setProxy] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [next, doctor] = await Promise.all([
        gretongProxyState(),
        gretongDoctor().catch(() => ""),
      ]);
      setState(next);
      setHealth(doctorHealth(doctor));
      setPool((current) => current || next.activePool);
    } catch (err: unknown) {
      toast.add({ title: "Gagal memuat proxy", description: String(err), type: "error" });
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    const timer = window.setInterval(() => void load(), 8000);
    return () => {
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [load]);

  const run = async (action: () => Promise<ProxyState>, okText: string) => {
    setBusy(true);
    try {
      const next = await action();
      setState(next);
      toast.add({ title: okText, type: "success" });
      await load();
    } catch (err: unknown) {
      toast.add({ title: "Aksi proxy gagal", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const add = () => {
    if (!proxy.trim()) return;
    void run(
      () => gretongProxyAdd(pool.trim() || null, proxy.trim()),
      "Proxy ditambahkan",
    ).then(() => setProxy(""));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <GlobeIcon className="size-4 text-muted-foreground" />
          Proxy / Exit route
          {state && <Badge variant="outline">aktif: {state.activePool}</Badge>}
          <Button size="sm" variant="outline" disabled={busy} onClick={() => void load()}>
            <RefreshCwIcon data-icon="inline-start" />
            Refresh
          </Button>
        </CardTitle>
        <CardDescription>
          Pool tersimpan di <code>~/.gretong/pools/</code>; memilih pool menyalin ke{" "}
          <code>~/.gretong/proxies.txt</code> dan Gretong langsung membaca ulang.
          {health && <span className="ml-1 font-mono text-[11px]">{health}</span>}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap gap-2">
          {state?.pools.map((item) => (
            <Button
              key={item.name}
              size="sm"
              variant={item.active ? "default" : "outline"}
              disabled={busy || item.active}
              onClick={() => void run(() => gretongProxyUse(item.name), `Pool ${item.name} aktif`)}
            >
              {item.name}
              <Badge variant="secondary">{item.count}</Badge>
            </Button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <Input
            value={pool}
            onChange={(event) => setPool(event.target.value)}
            placeholder={state?.activePool || "warp"}
            className="w-32"
          />
          <Input
            type="password"
            autoComplete="off"
            value={proxy}
            onChange={(event) => setProxy(event.target.value)}
            placeholder="user:pass@host:port atau socks5://..."
            className="min-w-60 flex-1"
          />
          <Button size="sm" disabled={busy || !proxy.trim()} onClick={add}>
            <PlusIcon data-icon="inline-start" />
            Tambah
          </Button>
        </div>

        <div className="flex flex-col gap-1">
          {!state || state.proxies.length === 0 ? (
            <p className="py-2 text-sm text-muted-foreground">Belum ada proxy aktif.</p>
          ) : (
            state.proxies.map((entry) => (
              <div
                key={`${entry.index}-${entry.masked}`}
                className="flex items-center justify-between gap-2 rounded-md border-b px-1.5 py-1.5 last:border-b-0"
              >
                <span className="truncate font-mono text-xs">{entry.masked}</span>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy}
                  onClick={() => void run(() => gretongProxyRemove(entry.index), "Proxy dihapus")}
                >
                  Hapus
                </Button>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  );
}
