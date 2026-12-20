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
import { BlockSelectRow, SwitchRow, UpdateSettingsCard } from "./SettingsCards";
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

          <UpdateSettingsCard />

          <Card>
            <CardHeader>
              <CardTitle>{t("settings.behavior")}</CardTitle>
              <CardDescription>{t("settings.behaviorDesc")}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-x-8 divide-y lg:grid-cols-2 lg:divide-y-0">
              <div className="flex flex-col divide-y">
                <SwitchRow
                  label="Shift+Tab ganti reasoning"
                  description="Pindah level reasoning dari input chat."
                  checked={settings.cycleReasoningShiftTab}
                  onChange={(next) => setSetting("cycleReasoningShiftTab", next)}
                />
                <SwitchRow
                  label="Petunjuk shortcut"
                  description="Tampilkan petunjuk keyboard saat prompt kosong."
                  checked={settings.showShortcutHints}
                  onChange={(next) => setSetting("showShortcutHints", next)}
                />
                <SwitchRow
                  label="Throughput token"
                  description="Tampilkan tok/s pada balasan agen terakhir."
                  checked={settings.showTokenThroughput}
                  onChange={(next) => setSetting("showTokenThroughput", next)}
                />
                <SwitchRow
                  label="Alasan persetujuan otomatis"
                  description="Tampilkan alasan tool dipersetujui otomatis (jika ada)."
                  checked={settings.showAutoApprovalReason}
                  onChange={(next) => setSetting("showAutoApprovalReason", next)}
                />
                <div className="flex flex-col gap-1.5 py-2.5">
                  <span className="text-sm font-medium">Budget per sesi (USD)</span>
                  <span className="text-xs text-muted-foreground">
                    0 = nonaktif. Notifikasi saat biaya sesi melewati batas.
                  </span>
                  <Input
                    type="number"
                    min={0}
                    step="0.01"
                    value={settings.budgetUsd}
                    onChange={(event) => setSetting("budgetUsd", Number(event.target.value) || 0)}
                    className="max-w-32"
                  />
                </div>
                <div className="flex flex-col gap-1.5 py-2.5">
                  <span className="text-sm font-medium">Timeout tugas (menit)</span>
                  <span className="text-xs text-muted-foreground">
                    Batas waktu satu tugas antrean sebelum dihentikan (1–600, default 30).
                  </span>
                  <Input
                    type="number"
                    min={1}
                    max={600}
                    value={settings.todoTimeoutMinutes}
                    onChange={(event) =>
                      setSetting(
                        "todoTimeoutMinutes",
                        Math.min(600, Math.max(1, Number(event.target.value) || 30)),
                      )
                    }
                    className="max-w-32"
                  />
                </div>
              </div>
              <div className="flex flex-col divide-y">
                <SwitchRow
                  label="Lanjutkan antrean tugas"
                  description="Lanjutkan tugas pending saat app dibuka bila antrean aktif."
                  checked={settings.resumeQueue}
                  onChange={(next) => setSetting("resumeQueue", next)}
                />
                <SwitchRow
                  label="Restart farm otomatis"
                  description="Restart runner (maks sekali per 5 menit) bila ingest >10 menit."
                  checked={settings.autoRestartFarm}
                  onChange={(next) => setSetting("autoRestartFarm", next)}
                />
                <SwitchRow
                  label="Backup harian"
                  description="Simpan backup lengkap ke folder data app sekali sehari (7 terakhir)."
                  checked={settings.dailyBackup}
                  onChange={(next) => setSetting("dailyBackup", next)}
                />
                <p className="pt-3 text-xs text-muted-foreground">
                  Pengaturan disimpan lokal (SQLite + cache UI), ikut backup/restore, dan langsung
                  dipakai saat blok berikutnya dibuat.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="xl:sticky xl:top-0">
          <SettingsPreview />
        </div>
      </div>
    </div>
  );
}
