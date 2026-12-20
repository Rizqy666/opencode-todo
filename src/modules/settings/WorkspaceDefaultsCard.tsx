import { useEffect, useState } from "react";

import { AgentModeSwitch } from "@/components/AgentModeSwitch";
import { DevPresetBar } from "@/components/DevPresetBar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useI18n } from "@/lib/i18n";
import { getExtensionsStatus, type ExtensionsStatus } from "@/lib/invoke";
import { setSetting, useAppSettings } from "@/lib/settings";
import { DefaultPicker } from "./DefaultPicker";

export function WorkspaceDefaultsCard() {
  const settings = useAppSettings();
  const t = useI18n();
  const [extensions, setExtensions] = useState<ExtensionsStatus | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      getExtensionsStatus()
        .then((status) => {
          if (active) setExtensions(status);
        })
        .catch(() => {});
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const mcpOptions = extensions?.mcp.map((server) => server.name) ?? [];
  const skillOptions = extensions?.skills.map((skill) => skill.id) ?? [];
  const pluginOptions = Array.from(
    new Set([
      ...(extensions?.pluginConfig.map((item) => item.package) ?? []),
      ...(extensions?.plugins.map((item) => item.id) ?? []),
    ]),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{t("settings.defaults")}</CardTitle>
        <CardDescription>{t("settings.defaultsDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2.5">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-sm font-medium">Mode agen default</span>
            <span className="text-xs text-muted-foreground">
              Kalem = hati-hati; Brutal = red team agresif untuk ruang kerja/sesi baru.
            </span>
          </div>
          <AgentModeSwitch
            mode={settings.defaultMode}
            onChange={(mode) => setSetting("defaultMode", mode)}
          />
        </div>
        <DevPresetBar
          advanced={{
            mcp: settings.defaultMcp,
            skills: settings.defaultSkills,
            plugins: settings.defaultPlugins,
            bundles: settings.defaultBundles ?? [],
            memoryProjects: [],
          }}
          preset={settings.activeDevPreset || null}
          onPresetChange={(preset) => setSetting("activeDevPreset", preset)}
          onAdvancedChange={(advanced) => {
            setSetting("defaultMcp", advanced.mcp);
            setSetting("defaultSkills", advanced.skills);
            setSetting("defaultPlugins", advanced.plugins);
            setSetting("defaultBundles", advanced.bundles);
          }}
          onExtensionsChanged={() => {
            getExtensionsStatus()
              .then(setExtensions)
              .catch(() => {});
          }}
        />
        {extensions === null ? (
          <div className="grid gap-4 lg:grid-cols-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            <DefaultPicker
              kind="mcp"
              title="MCP server"
              description="Server MCP yang aktif untuk ruang kerja baru."
              options={mcpOptions}
              value={settings.defaultMcp}
              onChange={(next) => setSetting("defaultMcp", next)}
            />
            <DefaultPicker
              kind="skills"
              title="Skill"
              description="Skill yang dilampirkan otomatis ke prompt ruang kerja."
              options={skillOptions}
              value={settings.defaultSkills}
              onChange={(next) => setSetting("defaultSkills", next)}
            />
            <DefaultPicker
              kind="plugins"
              title="Plugin"
              description="Plugin config yang dipakai ruang kerja baru."
              options={pluginOptions}
              value={settings.defaultPlugins}
              onChange={(next) => setSetting("defaultPlugins", next)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
