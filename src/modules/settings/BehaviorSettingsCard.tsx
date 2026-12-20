import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { setSetting, useAppSettings } from "@/lib/settings";
import { SwitchRow } from "./SettingsCards";

export function BehaviorSettingsCard() {
  const settings = useAppSettings();
  const t = useI18n();
  return (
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
              0 = nonaktif. Sesi dihentikan otomatis + notifikasi saat biaya melewati batas.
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
            <span className="text-sm font-medium">Budget harian (USD)</span>
            <span className="text-xs text-muted-foreground">
              0 = nonaktif. Chat baru & antrean todo berhenti bila biaya hari ini melewati batas.
            </span>
            <Input
              type="number"
              min={0}
              step="0.01"
              value={settings.dailyBudgetUsd}
              onChange={(event) => setSetting("dailyBudgetUsd", Number(event.target.value) || 0)}
              className="max-w-32"
            />
          </div>
          <div className="flex flex-col gap-1.5 py-2.5">
            <span className="text-sm font-medium">Model fallback</span>
            <span className="text-xs text-muted-foreground">
              Pisahkan dengan koma. Dipakai berurutan bila model sebelumnya kena limit/error. Format
              provider/model atau provider/model#variant.
            </span>
            <Input
              value={settings.fallbackModels}
              onChange={(event) => setSetting("fallbackModels", event.target.value)}
              placeholder="tokenharbor/..., openai/..."
              className="max-w-md font-mono text-xs"
            />
          </div>
          <div className="flex flex-col gap-1.5 py-2.5">
            <span className="text-sm font-medium">Auto-ringkas konteks (%)</span>
            <span className="text-xs text-muted-foreground">
              0 = nonaktif. Saat pemakaian konteks sesi aktif melewati ambang ini (maks 95), sesi
              dipadatkan otomatis ketika tidak ada balasan berjalan.
            </span>
            <Input
              type="number"
              min={0}
              max={95}
              value={settings.autoCompactPercent}
              onChange={(event) =>
                setSetting(
                  "autoCompactPercent",
                  Math.min(95, Math.max(0, Number(event.target.value) || 0)),
                )
              }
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
          <SwitchRow
            label="Auto-ringkas ke memori"
            description="Setelah balasan agent selesai, append ringkasan singkat ke .opencode/memory.md workspace."
            checked={settings.autoMemory}
            onChange={(next) => setSetting("autoMemory", next)}
          />
          <p className="pt-3 text-xs text-muted-foreground">
            Pengaturan disimpan lokal (SQLite + cache UI), ikut backup/restore, dan langsung dipakai
            saat blok berikutnya dibuat.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
