import { useCallback, useEffect, useState } from "react";
import { PlugIcon, PuzzleIcon, RefreshCwIcon, SparklesIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import {
  getExtensionsStatus,
  runServiceAction,
  toggleMcp,
  toggleSkill,
  type ExtensionsStatus,
} from "@/lib/invoke";

const RESTART_MESSAGE = "Skill berubah di disk. Restart service hop agar terbaca.";

export default function ExtensionsView() {
  const [status, setStatus] = useState<ExtensionsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [restartOpen, setRestartOpen] = useState(false);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    try {
      setStatus(await getExtensionsStatus());
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(initial);
  }, [load]);

  const onToggleSkill = async (id: string, enabled: boolean) => {
    setBusy(id);
    try {
      await toggleSkill(id, enabled);
      await load(true);
      setRestartOpen(true);
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah skill", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const onToggleMcp = async (name: string, connect: boolean) => {
    setBusy(name);
    try {
      await toggleMcp(name, connect);
      await load(true);
      toast.add({
        title: connect ? "MCP connected" : "MCP disconnected",
        description: name,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah MCP", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const restart = async () => {
    setRestartOpen(false);
    const result = await runServiceAction("restart");
    if (result.ok)
      toast.add({ title: "Service restart", description: result.message, type: "success" });
    else toast.add({ title: "Restart gagal", description: result.message, type: "error" });
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat extensions</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Extensions"
        description="Skill, MCP server, dan plugin yang tersedia untuk hop."
      >
        <Button variant="outline" size="sm" disabled={refreshing} onClick={() => void load(true)}>
          {refreshing ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RefreshCwIcon data-icon="inline-start" />
          )}
          Refresh
        </Button>
      </PageHeader>

      <Alert>
        <AlertTitle>On/off skill butuh restart</AlertTitle>
        <AlertDescription>
          Skill dipindah ke folder nonaktif milik app; service hop membaca ulang saat restart. MCP
          bisa connect/disconnect langsung.
        </AlertDescription>
      </Alert>

      {loading || !status ? (
        <Skeleton className="h-64" />
      ) : (
        <Tabs defaultValue="skills">
          <TabsList>
            <TabsTrigger value="skills">Skills ({status.skills.length})</TabsTrigger>
            <TabsTrigger value="mcp">MCP ({status.mcp.length})</TabsTrigger>
            <TabsTrigger value="plugins">Plugins ({status.plugins.length})</TabsTrigger>
          </TabsList>

          <TabsContent value="skills">
            {status.skills.length === 0 ? (
              <Empty className="border border-dashed">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <SparklesIcon />
                  </EmptyMedia>
                  <EmptyTitle>Belum ada skill</EmptyTitle>
                  <EmptyDescription>Folder skills di config masih kosong.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-2">
                {status.skills.map((skill) => (
                  <Card key={skill.id} size="sm">
                    <CardContent className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium">{skill.name}</span>
                          <Badge variant={skill.enabled ? "default" : "secondary"}>
                            {skill.enabled ? "enabled" : "disabled"}
                          </Badge>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {skill.id}
                          </span>
                        </div>
                        {skill.description && (
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {skill.description}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy === skill.id}
                        onClick={() => void onToggleSkill(skill.id, !skill.enabled)}
                      >
                        {busy === skill.id && <Spinner data-icon="inline-start" />}
                        {skill.enabled ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="mcp">
            {status.mcp.length === 0 ? (
              <Empty className="border border-dashed">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <PlugIcon />
                  </EmptyMedia>
                  <EmptyTitle>Belum ada MCP server</EmptyTitle>
                  <EmptyDescription>Tambahkan MCP di config hop.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-2">
                {status.mcp.map((server) => (
                  <Card key={server.name} size="sm">
                    <CardContent className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex items-center gap-2 text-sm font-medium">
                          {server.title ?? server.name}
                          <Badge variant={server.connected ? "default" : "secondary"}>
                            {server.status}
                          </Badge>
                        </span>
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {server.name}
                        </span>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy === server.name}
                        onClick={() => void onToggleMcp(server.name, !server.connected)}
                      >
                        {busy === server.name && <Spinner data-icon="inline-start" />}
                        {server.connected ? "Disconnect" : "Connect"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="plugins">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PuzzleIcon className="size-4 text-muted-foreground" />
                  Plugin terpasang
                </CardTitle>
                <CardDescription>
                  {status.plugins.length} plugin aktif. Plugin builtin dikelola hop; on/off plugin
                  config lewat file config.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto">
                {status.plugins.map((plugin) => (
                  <div
                    key={plugin.id}
                    className="flex items-center justify-between gap-2 border-b py-1.5 last:border-b-0"
                  >
                    <span className="min-w-0 truncate font-mono text-xs">{plugin.id}</span>
                    <span className="flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                      {plugin.source}
                      <Badge variant={plugin.status === "active" ? "default" : "secondary"}>
                        {plugin.status}
                      </Badge>
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <ConfirmDialog
        open={restartOpen}
        title="Restart service hop"
        message={RESTART_MESSAGE}
        confirmLabel="Restart"
        danger
        onConfirm={() => void restart()}
        onCancel={() => setRestartOpen(false)}
      />
    </div>
  );
}
