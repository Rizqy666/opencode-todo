import { useEffect, useState } from "react";
import { PlugIcon, PuzzleIcon, SparklesIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getExtensionsStatus, toggleMcp, toggleSkill, type ExtensionsStatus } from "@/lib/invoke";
import { statusLabel } from "@/modules/extensions/labels";

type AdvancedDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function AdvancedDialog({ open, onClose }: AdvancedDialogProps) {
  const [status, setStatus] = useState<ExtensionsStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setStatus(await getExtensionsStatus());
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    let stopped = false;
    const timer = window.setTimeout(() => {
      setLoading(true);
      getExtensionsStatus()
        .then((value) => {
          if (!stopped) {
            setStatus(value);
            setError(null);
          }
        })
        .catch((err: unknown) => {
          if (!stopped) setError(String(err));
        })
        .finally(() => {
          if (!stopped) setLoading(false);
        });
    }, 0);
    return () => {
      stopped = true;
      window.clearTimeout(timer);
    };
  }, [open]);

  const onMcp = async (name: string, connect: boolean) => {
    setBusy(name);
    try {
      await toggleMcp(name, connect);
      await load();
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setBusy(null);
    }
  };

  const onSkill = async (id: string, enabled: boolean) => {
    setBusy(id);
    try {
      await toggleSkill(id, enabled);
      await load();
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <SparklesIcon className="size-4 text-primary" />
            Lanjutan
          </DialogTitle>
          <DialogDescription>
            Panggil yang perlu saja: MCP yang disconnect dan skill yang nonaktif tidak makan
            resource.
          </DialogDescription>
        </DialogHeader>

        {error && <p className="text-sm text-destructive">{error}</p>}

        {loading || !status ? (
          <div className="flex flex-col gap-2">
            <Skeleton className="h-8 w-64" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
            <Skeleton className="h-12" />
          </div>
        ) : (
          <Tabs defaultValue="mcp">
            <TabsList className="h-auto w-full flex-wrap justify-start">
              <TabsTrigger value="mcp">MCP ({status.mcp.length})</TabsTrigger>
              <TabsTrigger value="skills">Skill ({status.skills.length})</TabsTrigger>
              <TabsTrigger value="plugins">Plugin ({status.plugins.length})</TabsTrigger>
            </TabsList>

            <TabsContent value="mcp" className="max-h-[55vh] overflow-y-auto">
              <div className="flex flex-col gap-2">
                {status.mcp.map((server) => (
                  <div
                    key={server.name}
                    className="flex items-center justify-between gap-3 rounded-lg border bg-card p-2.5"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-sm font-medium">
                        <PlugIcon className="size-3.5 text-muted-foreground" />
                        {server.title ?? server.name}
                        <Badge variant={server.connected ? "default" : "secondary"}>
                          {statusLabel(server.status)}
                        </Badge>
                      </span>
                      <span className="truncate font-mono text-[11px] text-muted-foreground">
                        {server.name}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === server.name}
                      onClick={() => void onMcp(server.name, !server.connected)}
                    >
                      {busy === server.name && <Spinner data-icon="inline-start" />}
                      {server.connected ? "Disconnect" : "Connect"}
                    </Button>
                  </div>
                ))}
                {status.mcp.length === 0 && (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    Belum ada server MCP.
                  </p>
                )}
              </div>
            </TabsContent>

            <TabsContent value="skills" className="max-h-[55vh] overflow-y-auto">
              <div className="flex flex-col gap-2">
                {status.skills.map((skill) => (
                  <div
                    key={skill.id}
                    className="flex items-center justify-between gap-3 rounded-lg border bg-card p-2.5"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-sm font-medium">
                        <SparklesIcon className="size-3.5 text-muted-foreground" />
                        {skill.name}
                        <Badge variant={skill.enabled ? "default" : "secondary"}>
                          {skill.enabled ? "enabled" : "disabled"}
                        </Badge>
                      </span>
                      {skill.description && (
                        <span className="line-clamp-1 text-xs text-muted-foreground">
                          {skill.description}
                        </span>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === skill.id}
                      onClick={() => void onSkill(skill.id, !skill.enabled)}
                    >
                      {busy === skill.id && <Spinner data-icon="inline-start" />}
                      {skill.enabled ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </div>
                ))}
                <p className="text-[11px] text-muted-foreground">
                  Perubahan skill dibaca saat layanan hop dimulai ulang.
                </p>
              </div>
            </TabsContent>

            <TabsContent value="plugins" className="max-h-[55vh] overflow-y-auto">
              <div className="flex flex-col gap-1">
                {status.plugins.map((plugin) => (
                  <div
                    key={plugin.id}
                    className="flex items-center justify-between gap-2 border-b py-1.5 last:border-b-0"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <PuzzleIcon className="size-3 shrink-0 text-muted-foreground" />
                      <span className="truncate font-mono text-xs">{plugin.id}</span>
                    </span>
                    <Badge variant={plugin.status === "active" ? "default" : "secondary"}>
                      {statusLabel(plugin.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            </TabsContent>
          </Tabs>
        )}
      </DialogContent>
    </Dialog>
  );
}
