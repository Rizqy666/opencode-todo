import { PageHeader } from "@/components/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { SettingsPreview } from "./SettingsPreview";
import {
  applyPreset,
  setSetting,
  useAppSettings,
  type BlockMode,
  type ReasoningMode,
} from "@/lib/settings";

function SwitchRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className="flex items-start justify-between gap-4 border-b py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={(next) => onChange(next)} />
    </div>
  );
}

function BlockSelectRow({
  label,
  description,
  value,
  options,
  onChange,
}: {
  label: string;
  description: string;
  value: string;
  options: { value: string; label: string }[];
  onChange: (value: string) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4 border-b py-3 last:border-b-0">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </div>
      <Select value={value} onValueChange={(next) => typeof next === "string" && onChange(next)}>
        <SelectTrigger size="sm" className="w-32 shrink-0">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
    </div>
  );
}

export default function SettingsView() {
  const settings = useAppSettings();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader title="Pengaturan" description="Tampilan, blok pesan, dan preferensi chat.">
        <Badge variant="outline">preset: {settings.preset}</Badge>
      </PageHeader>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <div className="grid gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Tampilan</CardTitle>
              <CardDescription>Identitas dan tampilan percakapan.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col">
              <div className="flex flex-col gap-1.5 border-b py-3">
                <span className="text-sm font-medium">Nama pengguna</span>
                <span className="text-xs text-muted-foreground">
                  Ditampilkan pada pesan kamu dalam percakapan.
                </span>
                <Input
                  value={settings.username}
                  onChange={(event) => setSetting("username", event.target.value)}
                  placeholder="Bian"
                  className="max-w-xs"
                />
              </div>

              <div className="flex flex-col gap-2 border-b py-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium">Ukuran font</span>
                  <span className="font-mono text-xs text-muted-foreground">
                    {settings.fontSize}px
                  </span>
                </div>
                <span className="text-xs text-muted-foreground">
                  Mengatur ukuran font antarmuka secara terpisah.
                </span>
                <input
                  type="range"
                  min={11}
                  max={18}
                  step={1}
                  value={settings.fontSize}
                  onChange={(event) => setSetting("fontSize", Number(event.target.value))}
                  className="w-full accent-primary"
                />
                <p className="text-sm">Contoh: Hop sedang mengerjakan tugas ini…</p>
              </div>

              <div className="flex flex-col gap-1.5 border-b py-3">
                <span className="text-sm font-medium">Preset tampilan</span>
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

              <SwitchRow
                label="Ganti level reasoning dengan Shift+Tab"
                description="Tekan Shift+Tab di input untuk pindah level reasoning."
                checked={settings.cycleReasoningShiftTab}
                onChange={(next) => setSetting("cycleReasoningShiftTab", next)}
              />
              <SwitchRow
                label="Tampilkan petunjuk shortcut"
                description="Tampilkan petunjuk keyboard saat prompt kosong."
                checked={settings.showShortcutHints}
                onChange={(next) => setSetting("showShortcutHints", next)}
              />
              <SwitchRow
                label="Tampilkan throughput token"
                description="Tampilkan tok/s pada balasan agen terakhir."
                checked={settings.showTokenThroughput}
                onChange={(next) => setSetting("showTokenThroughput", next)}
              />
              <SwitchRow
                label="Tampilkan alasan persetujuan otomatis"
                description="Tampilkan alasan tool dipersetujui otomatis (jika tersedia)."
                checked={settings.showAutoApprovalReason}
                onChange={(next) => setSetting("showAutoApprovalReason", next)}
              />
              <div className="flex flex-col gap-1.5 border-b py-3">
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
              <SwitchRow
                label="Lanjutkan antrean tugas saat app dibuka"
                description="Jika antrean sebelumnya aktif, tugas pending dilanjutkan otomatis."
                checked={settings.resumeQueue}
                onChange={(next) => setSetting("resumeQueue", next)}
              />
              <SwitchRow
                label="Mulai ulang farm otomatis saat stagnan"
                description="Restart runner otomatis (maks sekali per 5 menit) bila tidak ada ingest >10 menit."
                checked={settings.autoRestartFarm}
                onChange={(next) => setSetting("autoRestartFarm", next)}
              />
              <SwitchRow
                label="Backup harian"
                description="Simpan backup workspace & setting sekali sehari."
                checked={settings.dailyBackup}
                onChange={(next) => setSetting("dailyBackup", next)}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Blok pesan</CardTitle>
              <CardDescription>Kondisi awal saat blok pesan muncul.</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col">
              <BlockSelectRow
                label="Blok reasoning"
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
                label="Blok perintah terminal"
                description="Blok perintah terminal (execute)."
                value={settings.terminalBlocks}
                options={[
                  { value: "expanded", label: "Terbuka" },
                  { value: "collapsed", label: "Tertutup" },
                ]}
                onChange={(value) => setSetting("terminalBlocks", value as BlockMode)}
              />
              <BlockSelectRow
                label="Blok edit kode"
                description="Blok patched / edit file."
                value={settings.codeEditBlocks}
                options={[
                  { value: "expanded", label: "Terbuka" },
                  { value: "collapsed", label: "Tertutup" },
                ]}
                onChange={(value) => setSetting("codeEditBlocks", value as BlockMode)}
              />
              <BlockSelectRow
                label="Blok tool MCP & umum"
                description="Tool selain execute dan edit."
                value={settings.mcpToolBlocks}
                options={[
                  { value: "expanded", label: "Terbuka" },
                  { value: "collapsed", label: "Tertutup" },
                ]}
                onChange={(value) => setSetting("mcpToolBlocks", value as BlockMode)}
              />

              <Separator className="my-3" />
              <p className="text-xs text-muted-foreground">
                Pengaturan disimpan lokal dan langsung dipakai saat blok berikutnya dibuat.
              </p>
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
