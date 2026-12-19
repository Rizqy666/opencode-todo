import { useEffect, useState } from "react";
import { CheckIcon } from "lucide-react";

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
  activeId?: string | null;
  onActiveChange?: (id: string) => void;
};

export function DevPresetBar({ onApplied, activeId, onActiveChange }: DevPresetBarProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [bundles, setBundles] = useState<SkillBundle[]>([]);
  const [localActive, setLocalActive] = useState<string | null>(null);
  const active = activeId === undefined ? localActive : activeId;

  useEffect(() => {
    let isActive = true;
    const timer = window.setTimeout(() => {
      extensionsBundles()
        .then((items) => {
          if (isActive) setBundles(items);
        })
        .catch(() => {});
    }, 0);
    return () => {
      isActive = false;
      window.clearTimeout(timer);
    };
  }, []);

  const markActive = (id: string) => {
    if (activeId === undefined) setLocalActive(id);
    onActiveChange?.(id);
  };

  const apply = async (tier: PresetTier) => {
    if (busy) return;
    setBusy(tier);
    try {
      const result = await applyDevPreset(tier);
      onApplied(result.advanced);
      markActive(`p:${tier}`);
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
      markActive(`b:${bundle.id}`);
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

  const button = (
    id: string,
    label: string,
    title: string,
    onClick: () => void,
    busyKey: string,
  ) => {
    const isActive = active === id;
    return (
      <Button
        key={id}
        type="button"
        size="sm"
        variant={isActive ? "default" : "outline"}
        disabled={busy !== null}
        title={isActive ? `${title} (aktif)` : title}
        aria-pressed={isActive}
        onClick={onClick}
      >
        {busy === busyKey ? (
          <Spinner data-icon="inline-start" />
        ) : isActive ? (
          <CheckIcon data-icon="inline-start" />
        ) : null}
        {label}
      </Button>
    );
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-dashed p-3">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium">Preset development</span>
        <span className="text-[11px] text-muted-foreground">
          Pilih satu tingkatan (hanya satu yang aktif) — skill/MCP yang belum terpasang otomatis
          dipasang dari skills.sh / CLI hop, lalu dipilihkan sesuai level.
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {DEV_PRESETS.map((preset) =>
          button(
            `p:${preset.id}`,
            preset.label,
            preset.description,
            () => void apply(preset.id),
            preset.id,
          ),
        )}
      </div>
      {bundles.length > 0 && (
        <>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Paket skill</span>
            <span className="text-[11px] text-muted-foreground">
              Paket bawaan & custom dari tab Ekstensi → Paket. Satu aktif; yang belum terpasang
              otomatis diunduh.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {bundles.map((bundle) =>
              button(
                `b:${bundle.id}`,
                bundle.name,
                bundle.description,
                () => void applyBundle(bundle),
                `bundle:${bundle.id}`,
              ),
            )}
          </div>
        </>
      )}
    </div>
  );
}
