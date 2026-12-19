import { useEffect, useState } from "react";
import { CheckIcon, PackageIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { selectedBundles } from "@/lib/advanced";
import {
  extensionsApplyBundle,
  extensionsBundles,
  type SkillBundle,
  type WorkshopAdvanced,
} from "@/lib/invoke";
import { applyDevPreset, DEV_PRESETS, type PresetTier } from "@/lib/presets";

type DevPresetBarProps = {
  advanced: WorkshopAdvanced;
  preset: string | null;
  onAdvancedChange: (next: WorkshopAdvanced) => void;
  onPresetChange?: (preset: PresetTier) => void;
  onExtensionsChanged?: () => void;
};

export function DevPresetBar({
  advanced,
  preset,
  onAdvancedChange,
  onPresetChange,
  onExtensionsChanged,
}: DevPresetBarProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [bundles, setBundles] = useState<SkillBundle[]>([]);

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

  const applyPreset = async (tier: PresetTier) => {
    if (busy) return;
    setBusy(tier);
    try {
      const result = await applyDevPreset(tier);
      onAdvancedChange({
        ...advanced,
        mcp: result.advanced.mcp,
        skills: result.advanced.skills,
        plugins: result.advanced.plugins,
      });
      onPresetChange?.(tier);
      onExtensionsChanged?.();
      const presetInfo = DEV_PRESETS.find((item) => item.id === tier);
      toast.add({
        title: `Preset ${presetInfo?.label ?? tier} diterapkan`,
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

  const toggleBundle = async (bundle: SkillBundle) => {
    if (busy) return;
    const active = advanced.bundles.includes(bundle.id);
    if (active) {
      onAdvancedChange({
        ...advanced,
        bundles: advanced.bundles.filter((id) => id !== bundle.id),
      });
      return;
    }
    setBusy(`bundle:${bundle.id}`);
    try {
      const result = await extensionsApplyBundle(bundle.id);
      onAdvancedChange({ ...advanced, bundles: [...advanced.bundles, bundle.id] });
      onExtensionsChanged?.();
      toast.add({
        title: `Paket ${bundle.name} diterapkan`,
        description:
          result.messages.length > 0
            ? result.messages.join(" · ")
            : `${result.skills.length} skill, ${result.mcp.length} MCP ditambahkan.`,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menerapkan paket", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const activeBundles = selectedBundles(advanced, bundles);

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
        {DEV_PRESETS.map((item) => {
          const isActive = preset === item.id;
          return (
            <Button
              key={item.id}
              type="button"
              size="sm"
              variant={isActive ? "default" : "outline"}
              disabled={busy !== null}
              title={isActive ? `${item.description} (aktif)` : item.description}
              aria-pressed={isActive}
              onClick={() => void applyPreset(item.id)}
            >
              {busy === item.id ? (
                <Spinner data-icon="inline-start" />
              ) : isActive ? (
                <CheckIcon data-icon="inline-start" />
              ) : null}
              {item.label}
            </Button>
          );
        })}
      </div>

      {bundles.length > 0 && (
        <>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-medium">Paket skill</span>
            <span className="text-[11px] text-muted-foreground">
              Paket bawaan & custom dari tab Ekstensi → Paket. Bisa pilih lebih dari satu; yang
              belum terpasang otomatis diunduh. Buat paket custom di Ekstensi → Paket.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {bundles.map((bundle) => {
              const isActive = advanced.bundles.includes(bundle.id);
              return (
                <Button
                  key={bundle.id}
                  type="button"
                  size="sm"
                  variant={isActive ? "default" : "outline"}
                  disabled={busy !== null}
                  title={isActive ? `${bundle.description} (aktif)` : bundle.description}
                  aria-pressed={isActive}
                  onClick={() => void toggleBundle(bundle)}
                >
                  {busy === `bundle:${bundle.id}` ? (
                    <Spinner data-icon="inline-start" />
                  ) : isActive ? (
                    <CheckIcon data-icon="inline-start" />
                  ) : (
                    <PackageIcon data-icon="inline-start" />
                  )}
                  {bundle.name}
                </Button>
              );
            })}
          </div>
          {activeBundles.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {activeBundles.map((bundle) => (
                <span
                  key={bundle.id}
                  className="rounded-full border border-primary/30 bg-primary/10 px-2 py-0.5 text-[10px] text-muted-foreground"
                >
                  {bundle.name}: {bundle.skills.length} skill
                  {bundle.mcp.length > 0 ? ` · ${bundle.mcp.length} MCP` : ""}
                  {bundle.plugins.length > 0 ? ` · ${bundle.plugins.length} plugin` : ""}
                </span>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}
