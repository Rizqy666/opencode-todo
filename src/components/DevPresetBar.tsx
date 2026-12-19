import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import type { WorkshopAdvanced } from "@/lib/invoke";
import { applyDevPreset, DEV_PRESETS, type PresetTier } from "@/lib/presets";

type DevPresetBarProps = {
  onApplied: (advanced: WorkshopAdvanced) => void;
};

export function DevPresetBar({ onApplied }: DevPresetBarProps) {
  const [busy, setBusy] = useState<PresetTier | null>(null);

  const apply = async (tier: PresetTier) => {
    if (busy) return;
    setBusy(tier);
    try {
      const result = await applyDevPreset(tier);
      onApplied(result.advanced);
      const preset = DEV_PRESETS.find((item) => item.id === tier);
      toast.add({
        title: `Preset ${preset?.label ?? tier} diterapkan`,
        description:
          result.messages.length > 0
            ? result.messages.join(" · ")
            : `${result.advanced.mcp.length} MCP, ${result.advanced.skills.length} skill, ${result.advanced.plugins.length} plugin dipilih.`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menerapkan preset", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">Preset development</span>
        <span className="text-[11px] text-muted-foreground">
          Pilih tingkatan — skill/MCP yang belum terpasang otomatis dipasang dari skills.sh / CLI
          hop, lalu dipilihkan sesuai level.
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {DEV_PRESETS.map((preset) => (
          <Button
            key={preset.id}
            type="button"
            size="sm"
            variant="outline"
            disabled={busy !== null}
            title={preset.description}
            onClick={() => void apply(preset.id)}
          >
            {busy === preset.id && <Spinner data-icon="inline-start" />}
            {preset.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
