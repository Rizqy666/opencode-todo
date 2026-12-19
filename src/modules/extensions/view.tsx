import { useCallback, useEffect, useState } from "react";

import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
import { RefreshButton } from "@/components/RefreshButton";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import { getExtensionsStatus, runServiceAction, type ExtensionsStatus } from "@/lib/invoke";
import { BundlesTab } from "./BundlesTab";
import { CatalogTab } from "./CatalogTab";
import { McpTab } from "./McpTab";
import { PluginsTab } from "./PluginsTab";
import { SkillsTab } from "./SkillsTab";
const RESTART_MESSAGE = "Perubahan ekstensi di disk. Restart service hop agar terbaca.";

export default function ExtensionsView() {
  const t = useI18n();
  const [status, setStatus] = useState<ExtensionsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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

  const restart = async () => {
    setRestartOpen(false);
    const result = await runServiceAction("restart");
    if (result.ok)
      toast.add({ title: "Service restart", description: result.message, type: "success" });
    else toast.add({ title: "Mulai ulang gagal", description: result.message, type: "error" });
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
  const askRestart = () => setRestartOpen(true);

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t("extensions.title")} description={t("extensions.desc")}>
        <RefreshButton
          loading={loading || refreshing}
          onRefresh={() => {
            setLoading(true);
            void load(true);
          }}
        />
      </PageHeader>

      <Alert>
        <AlertTitle>Perubahan butuh restart service</AlertTitle>
        <AlertDescription>
          Skill dipindah ke folder nonaktif milik app; MCP connect/disconnect langsung aktif. Config{" "}
          <code>opencode.json</code> ditulis ulang atomik setelah backup dan dibaca ulang saat
          service hop restart.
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
        </Tabs>
      )}

      <ConfirmDialog
        open={restartOpen}
        title="Mulai ulang layanan hop"
        message={RESTART_MESSAGE}
        confirmLabel="Restart"
        danger
        onConfirm={() => void restart()}
        onCancel={() => setRestartOpen(false)}
      />
    </div>
  );
}
