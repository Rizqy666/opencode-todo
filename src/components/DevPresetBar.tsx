import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  extensionsApplyBundle,
  extensionsBundles,
  type SkillBundle,
  type WorkshopAdvanced,
} from "@/lib/invoke";
import { applyDevPreset, DEV_PRESETS, type PresetTier } from "@/lib/presets";

type DevPresetBarProps = {
  onApplied: (advanced: WorkshopAdvanced) => void;
};

export function DevPresetBar({ onApplied }: DevPresetBarProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [bundles, setBundles] = useState<SkillBundle[]>([]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      extensionsBundles()
        .then((items) => {
          if (active) setBundles(items);
        })
        .catch(() => {});
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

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

  const applyBundle = async (bundle: SkillBundle) => {
    if (busy) return;
    setBusy(`bundle:${bundle.id}`);
    try {
      const result = await extensionsApplyBundle(bundle.id);
      onApplied({
        mcp: result.mcp,
        skills: result.skills,
        plugins: result.plugins,
        memoryProjects: [],
      });
      toast.add({
        title: `Paket ${bundle.name} diterapkan`,
        description:
          result.messages.length > 0
            ? result.messages.join(" · ")
            : `${result.skills.length} skill, ${result.mcp.length} MCP dipilih.`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menerapkan paket", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed p-3">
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
      {bundles.length > 0 && (
        <>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Paket skill</span>
            <span className="text-[11px] text-muted-foreground">
              Paket bawaan & custom dari tab Ekstensi → Paket. Yang belum terpasang otomatis
              diunduh.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {bundles.map((bundle) => (
              <Button
                key={bundle.id}
                type="button"
                size="sm"
                variant="secondary"
                disabled={busy !== null}
                title={bundle.description}
                onClick={() => void applyBundle(bundle)}
              >
                {busy === `bundle:${bundle.id}` && <Spinner data-icon="inline-start" />}
                {bundle.name}
              </Button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
