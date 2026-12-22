import { useState } from "react";
import { PuzzleIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { togglePlugin, type PluginConfigEntry, type PluginInfo } from "@/lib/invoke";
import { ListToolbar } from "./ListToolbar";
import { statusLabel } from "./labels";
import { useListPager } from "./useListPager";

type PluginsTabProps = {
  plugins: PluginInfo[];
  pluginConfig: PluginConfigEntry[];
  onChanged: () => Promise<void>;
  onRestart: () => void;
};

const configSearch = (entry: PluginConfigEntry) =>
  `${entry.package} ${entry.enabled ? "aktif" : "nonaktif"}`;
const pluginSearch = (plugin: PluginInfo) => `${plugin.id} ${plugin.source} ${plugin.status}`;

export function PluginsTab({ plugins, pluginConfig, onChanged, onRestart }: PluginsTabProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const configPager = useListPager(pluginConfig, configSearch);
  const pluginPager = useListPager(plugins, pluginSearch);

  const onToggle = async (pkg: string, enabled: boolean) => {
    setBusy(pkg);
    try {
      await togglePlugin(pkg, enabled);
      await onChanged();
      onRestart();
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah plugin", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Card size="sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PuzzleIcon className="size-4 text-muted-foreground" />
            Plugin di config
          </CardTitle>
          <CardDescription>
            On/off menulis ulang <code>opencode.json</code> secara atomik setelah backup; entri
            nonaktif disimpan di state app. Berlaku setelah service hop di-restart.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {pluginConfig.length === 0 ? (
            <p className="text-xs text-muted-foreground">Belum ada plugin di config global.</p>
          ) : (
            <>
              <ListToolbar
                query={configPager.query}
                onQueryChange={configPager.setQuery}
                placeholder="Cari plugin di config…"
                page={configPager.page}
                pageCount={configPager.pageCount}
                filteredCount={configPager.filteredCount}
                total={configPager.total}
                onPageChange={configPager.setPage}
              />
              {configPager.filteredCount === 0 ? (
                <p className="text-xs text-muted-foreground">Tidak ada plugin yang cocok.</p>
              ) : (
                configPager.paged.map((entry) => (
                  <div
                    key={entry.package}
                    className="flex items-center justify-between gap-3 border-b py-1.5 last:border-b-0"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="truncate font-mono text-xs">{entry.package}</span>
                      <Badge variant={entry.enabled ? "default" : "secondary"} className="w-fit">
                        {entry.enabled ? "aktif" : "nonaktif"}
                      </Badge>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === entry.package}
                      onClick={() => void onToggle(entry.package, !entry.enabled)}
                    >
                      {busy === entry.package && <Spinner data-icon="inline-start" />}
                      {entry.enabled ? "Nonaktifkan" : "Aktifkan"}
                    </Button>
                  </div>
                ))
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Card size="sm">
        <CardHeader>
          <CardTitle>Plugin berjalan</CardTitle>
          <CardDescription>
            {plugins.length} plugin dimuat service hop saat ini (termasuk builtin).
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          {plugins.length > 0 && (
            <ListToolbar
              query={pluginPager.query}
              onQueryChange={pluginPager.setQuery}
              placeholder="Cari plugin berjalan (id, sumber)…"
              page={pluginPager.page}
              pageCount={pluginPager.pageCount}
              filteredCount={pluginPager.filteredCount}
              total={pluginPager.total}
              onPageChange={pluginPager.setPage}
            />
          )}
          <div className="flex flex-col gap-1">
            {pluginPager.paged.map((plugin) => (
              <div
                key={plugin.id}
                className="flex items-center justify-between gap-2 border-b py-1.5 last:border-b-0"
              >
                <span className="min-w-0 truncate font-mono text-xs">{plugin.id}</span>
                <span className="flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                  {plugin.source}
                  <Badge variant={plugin.status === "active" ? "default" : "secondary"}>
                    {statusLabel(plugin.status)}
                  </Badge>
                </span>
              </div>
            ))}
            {pluginPager.filteredCount === 0 && (
              <p className="text-xs text-muted-foreground">Tidak ada plugin yang cocok.</p>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}