import { PageHeader } from "@/components/PageHeader";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  applyPreset,
  setSetting,
  useAppSettings,
  type BlockMode,
  type ReasoningMode,
} from "@/lib/settings";
import { BehaviorSettingsCard } from "./BehaviorSettingsCard";
import { BlockSelectRow, UpdateSettingsCard } from "./SettingsCards";
import { ModelStatsCard } from "./ModelStatsCard";
import { WorkspaceDefaultsCard } from "./WorkspaceDefaultsCard";
import { SettingsPreview } from "./SettingsPreview";

export default function SettingsView() {
  const settings = useAppSettings();
  const t = useI18n();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title={t("settings.title")} description={t("settings.desc")}>
        <Badge variant="outline">preset: {settings.preset}</Badge>
      </PageHeader>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="flex min-w-0 flex-col gap-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>{t("settings.profile")}</CardTitle>
                <CardDescription>{t("settings.profileDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-3">
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">{t("settings.language")}</span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={settings.language !== "en" ? "default" : "outline"}
                      onClick={() => setSetting("language", "id")}
                    >
                      Indonesia
                    </Button>
                    <Button
                      size="sm"
                      variant={settings.language === "en" ? "default" : "outline"}
                      onClick={() => setSetting("language", "en")}
                    >
                      English
                    </Button>
                  </div>
                  <span className="text-[11px] text-muted-foreground">
                    Label dan teks antarmuka (termasuk dialog, toast, dan notifikasi) mengikuti
                    bahasa ini.
                  </span>
                </div>
                <div className="flex flex-col gap-1.5">
                  <span className="text-sm font-medium">{t("settings.username")}</span>
                  <Input
                    value={settings.username}
                    onChange={(event) => setSetting("username", event.target.value)}
                    placeholder="Bian"
                    className="max-w-xs"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{t("settings.fontSize")}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      {settings.fontSize}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={11}
                    max={18}
                    step={1}
                    value={settings.fontSize}
                    onChange={(event) => setSetting("fontSize", Number(event.target.value))}
                    className="w-full accent-primary"
                  />
                  <p className="text-xs text-muted-foreground">
                    Contoh: Hop sedang mengerjakan tugas ini…
                  </p>
                </div>
                <Separator />
                <div className="flex flex-col gap-2">
                  <span className="text-sm font-medium">{t("settings.preset")}</span>
                  <span className="text-xs text-muted-foreground">
                    Mengubah tampilan blok dan font, bukan izin.
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant={settings.preset === "comfortable" ? "default" : "outline"}
                      onClick={() => applyPreset("comfortable")}
                    >
                      Comfortable
                    </Button>
                    <Button
                      size="sm"
                      variant={settings.preset === "compact" ? "default" : "outline"}
                      onClick={() => applyPreset("compact")}
                    >
                      Compact
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>{t("settings.blocks")}</CardTitle>
                <CardDescription>{t("settings.blocksDesc")}</CardDescription>
              </CardHeader>
              <CardContent className="flex flex-col gap-2">
                <BlockSelectRow
                  label="Reasoning"
                  description="Terbuka, pratinjau singkat, atau judul saja."
                  value={settings.reasoningBlocks}
                  options={[
                    { value: "expanded", label: "Terbuka" },
                    { value: "preview", label: "Pratinjau" },
                    { value: "headline", label: "Judul saja" },
                  ]}
                  onChange={(value) => setSetting("reasoningBlocks", value as ReasoningMode)}
                />
                <BlockSelectRow
                  label="Perintah terminal"
                  description="Blok perintah terminal (execute)."
                  value={settings.terminalBlocks}
                  options={[
                    { value: "expanded", label: "Terbuka" },
                    { value: "collapsed", label: "Tertutup" },
                  ]}
                  onChange={(value) => setSetting("terminalBlocks", value as BlockMode)}
                />
                <BlockSelectRow
                  label="Edit kode"
                  description="Blok patched / edit file."
                  value={settings.codeEditBlocks}
                  options={[
                    { value: "expanded", label: "Terbuka" },
                    { value: "collapsed", label: "Tertutup" },
                  ]}
                  onChange={(value) => setSetting("codeEditBlocks", value as BlockMode)}
                />
                <BlockSelectRow
                  label="Tool MCP & umum"
                  description="Tool selain execute dan edit."
                  value={settings.mcpToolBlocks}
                  options={[
                    { value: "expanded", label: "Terbuka" },
                    { value: "collapsed", label: "Tertutup" },
                  ]}
                  onChange={(value) => setSetting("mcpToolBlocks", value as BlockMode)}
                />
              </CardContent>
            </Card>
          </div>

          <WorkspaceDefaultsCard />

          <ModelStatsCard />

          <UpdateSettingsCard />

          <BehaviorSettingsCard />
        </div>

        <div className="xl:sticky xl:top-0">
          <SettingsPreview />
        </div>
      </div>
    </div>
  );
}