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
      <PageHeader title="Settings" description="Tampilan, blok pesan, dan preferensi chat.">
        <Badge variant="outline">preset: {settings.preset}</Badge>
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Display</CardTitle>
            <CardDescription>Identitas dan tampilan chat.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col">
            <div className="flex flex-col gap-1.5 border-b py-3">
              <span className="text-sm font-medium">Username</span>
              <span className="text-xs text-muted-foreground">
                Ditampilkan di pesan kamu dalam percakapan.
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
                <span className="text-sm font-medium">Font size</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {settings.fontSize}px
                </span>
              </div>
              <span className="text-xs text-muted-foreground">
                Mengatur ukuran font UI aplikasi secara independen.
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
              <span className="text-sm font-medium">Display preset</span>
              <span className="text-xs text-muted-foreground">
                Mengubah default tampilan blok dan font, bukan izin.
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
              label="Cycle reasoning effort with Shift+Tab"
              description="Shift+Tab di input untuk pindah level reasoning."
              checked={settings.cycleReasoningShiftTab}
              onChange={(next) => setSetting("cycleReasoningShiftTab", next)}
            />
            <SwitchRow
              label="Show shortcut hints"
              description="Tampilkan hint keyboard di prompt kosong."
              checked={settings.showShortcutHints}
              onChange={(next) => setSetting("showShortcutHints", next)}
            />
            <SwitchRow
              label="Show token throughput"
              description="Tampilkan tok/s pada pesan assistant terakhir."
              checked={settings.showTokenThroughput}
              onChange={(next) => setSetting("showTokenThroughput", next)}
            />
            <SwitchRow
              label="Show auto-approval reason"
              description="Tampilkan alasan tool call di-approve otomatis (jika tersedia)."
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
              label="Backup harian"
              description="Simpan backup workspace & setting sekali sehari."
              checked={settings.dailyBackup}
              onChange={(next) => setSetting("dailyBackup", next)}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Blocks</CardTitle>
            <CardDescription>Kondisi awal saat blok pesan muncul.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col">
            <BlockSelectRow
              label="Reasoning blocks"
              description="Expanded, preview singkat, atau headline saja."
              value={settings.reasoningBlocks}
              options={[
                { value: "expanded", label: "Expanded" },
                { value: "preview", label: "Preview" },
                { value: "headline", label: "Headline" },
              ]}
              onChange={(value) => setSetting("reasoningBlocks", value as ReasoningMode)}
            />
            <BlockSelectRow
              label="Terminal command blocks"
              description="Blok perintah terminal (execute)."
              value={settings.terminalBlocks}
              options={[
                { value: "expanded", label: "Expanded" },
                { value: "collapsed", label: "Collapsed" },
              ]}
              onChange={(value) => setSetting("terminalBlocks", value as BlockMode)}
            />
            <BlockSelectRow
              label="Code edit blocks"
              description="Blok patched / edit file."
              value={settings.codeEditBlocks}
              options={[
                { value: "expanded", label: "Expanded" },
                { value: "collapsed", label: "Collapsed" },
              ]}
              onChange={(value) => setSetting("codeEditBlocks", value as BlockMode)}
            />
            <BlockSelectRow
              label="MCP & generic tool blocks"
              description="Tool selain execute dan edit."
              value={settings.mcpToolBlocks}
              options={[
                { value: "expanded", label: "Expanded" },
                { value: "collapsed", label: "Collapsed" },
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
    </div>
  );
}
