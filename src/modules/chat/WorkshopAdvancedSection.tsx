import { DevPresetBar } from "@/components/DevPresetBar";
import { MultiSelectField } from "@/components/MultiSelectField";
import type { WorkshopAdvanced } from "@/lib/invoke";
import type { PresetTier } from "@/lib/presets";

type WorkshopAdvancedSectionProps = {
  advanced: WorkshopAdvanced;
  preset: string | null;
  mcpOptions: string[];
  skillOptions: string[];
  pluginOptions: string[];
  memoryOptions: string[];
  onAdvancedChange: (next: WorkshopAdvanced) => void;
  onPresetChange: (preset: PresetTier) => void;
  onExtensionsChanged: () => void;
};

export function WorkshopAdvancedSection({
  advanced,
  preset,
  mcpOptions,
  skillOptions,
  pluginOptions,
  memoryOptions,
  onAdvancedChange,
  onPresetChange,
  onExtensionsChanged,
}: WorkshopAdvancedSectionProps) {
  return (
    <div className="flex flex-col gap-4 border-t pt-3">
      <DevPresetBar
        advanced={advanced}
        preset={preset}
        onAdvancedChange={onAdvancedChange}
        onPresetChange={onPresetChange}
        onExtensionsChanged={onExtensionsChanged}
      />
      <MultiSelectField
        label="MCP server"
        options={mcpOptions}
        value={advanced.mcp}
        onChange={(mcp) => onAdvancedChange({ ...advanced, mcp })}
      />
      <MultiSelectField
        label="Skill"
        options={skillOptions}
        value={advanced.skills}
        onChange={(skills) => onAdvancedChange({ ...advanced, skills })}
      />
      <MultiSelectField
        label="Plugin"
        options={pluginOptions}
        value={advanced.plugins}
        onChange={(plugins) => onAdvancedChange({ ...advanced, plugins })}
      />
      <MultiSelectField
        label="Memori codebase (link sesi lain)"
        description="Project terindeks codebase-memory-mcp yang boleh dibaca sesi di workspace ini."
        options={memoryOptions}
        value={advanced.memoryProjects ?? []}
        onChange={(memoryProjects) => onAdvancedChange({ ...advanced, memoryProjects })}
      />
    </div>
  );
}
