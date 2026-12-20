import { useCallback, useEffect, useState } from "react";

import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { getExtensionsStatus, runServiceAction, type ExtensionsStatus } from "@/lib/invoke";
import { BundlesTab } from "./BundlesTab";
import { CatalogTab } from "./CatalogTab";
import { DefinitionsTab } from "./DefinitionsTab";
import { McpTab } from "./McpTab";
import { PluginsTab } from "./PluginsTab";
import { SkillsTab } from "./SkillsTab";

const RESTART_MESSAGE =
  "Perubahan ekstensi di disk. Restart service hop agar terbaca (satu restart untuk semua perubahan).";

export default function ExtensionsView() {
  const t = useI18n();
  const [status, setStatus] = useState<ExtensionsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [restartOpen, setRestartOpen] = useState(false);
  const [pendingRestart, setPendingRestart] = useState(0);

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

  const restart = async () => {
    setRestartOpen(false);
    const result = await runServiceAction("restart");
    if (result.ok) {
      setPendingRestart(0);
      toast.add({ title: "Service restart", description: result.message, type: "success" });
      void load(true);
    } else {
      toast.add({ title: "Mulai ulang gagal", description: result.message, type: "error" });
    }
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat ekstensi</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  const changed = () => load(true);
  const askRestart = () => setPendingRestart((count) => count + 1);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t("extensions.title")} description={t("extensions.desc")}>
        {pendingRestart > 0 && (
          <Button size="sm" variant="destructive" onClick={() => setRestartOpen(true)}>
            Restart layanan ({pendingRestart})
          </Button>
        )}
        <RefreshButton
          loading={loading || refreshing}
          onRefresh={() => {
            setLoading(true);
            void load(true);
          }}
        />
      </PageHeader>

      <Alert>
        <AlertTitle>
          {pendingRestart > 0
            ? `${pendingRestart} perubahan menunggu restart service`
            : "Perubahan butuh restart service"}
        </AlertTitle>
        <AlertDescription>
          Skill dipindah ke folder nonaktif milik app; MCP connect/disconnect langsung aktif. Config{" "}
          <code>opencode.json</code> ditulis ulang atomik setelah backup dan dibaca ulang saat
          service hop restart. Klik tombol restart sekali setelah selesai mengubah beberapa item.
        </AlertDescription>
      </Alert>

      {loading || !status ? (
        <Skeleton className="h-64" />
      ) : (
        <Tabs defaultValue="skills">
          <TabsList className="h-auto w-full flex-wrap justify-start">
            <TabsTrigger value="skills">Skill ({status.skills.length})</TabsTrigger>
            <TabsTrigger value="mcp">MCP ({status.mcp.length})</TabsTrigger>
            <TabsTrigger value="plugins">Plugin ({status.plugins.length})</TabsTrigger>
            <TabsTrigger value="agents">Agent ({status.agents.length})</TabsTrigger>
            <TabsTrigger value="commands">Command ({status.commands.length})</TabsTrigger>
            <TabsTrigger value="bundles">Paket</TabsTrigger>
            <TabsTrigger value="catalog">skills.sh</TabsTrigger>
          </TabsList>

          <TabsContent value="skills">
            <SkillsTab skills={status.skills} onChanged={changed} onRestart={askRestart} />
          </TabsContent>

          <TabsContent value="mcp">
            <McpTab servers={status.mcp} onChanged={changed} onRestart={askRestart} />
          </TabsContent>

          <TabsContent value="bundles">
            <BundlesTab extensions={status} onChanged={changed} onRestart={askRestart} />
          </TabsContent>

          <TabsContent value="catalog">
            <CatalogTab skills={status.skills} onChanged={changed} onRestart={askRestart} />
          </TabsContent>

          <TabsContent value="plugins">
            <PluginsTab
              plugins={status.plugins}
              pluginConfig={status.pluginConfig}
              onChanged={changed}
              onRestart={askRestart}
            />
          </TabsContent>

          <TabsContent value="agents">
            <DefinitionsTab
              kind="agents"
              items={status.agents}
              onChanged={changed}
              onRestart={askRestart}
            />
          </TabsContent>

          <TabsContent value="commands">
            <DefinitionsTab
              kind="commands"
              items={status.commands}
              onChanged={changed}
              onRestart={askRestart}
            />
          </TabsContent>
        </Tabs>
      )}

      <ConfirmDialog
        open={restartOpen}
        title="Mulai ulang layanan hop"
        message={`${RESTART_MESSAGE} (${pendingRestart} perubahan tertunda)`}
        confirmLabel="Restart"
        danger
        onConfirm={() => void restart()}
        onCancel={() => setRestartOpen(false)}
      />
    </div>
  );
}
