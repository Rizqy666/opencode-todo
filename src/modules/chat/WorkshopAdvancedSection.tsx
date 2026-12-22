import { AgentModeSwitch } from "@/components/AgentModeSwitch";
import { DevPresetBar } from "@/components/DevPresetBar";
import { MultiSelectField } from "@/components/MultiSelectField";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { modeFromAdvanced } from "@/lib/agent-mode";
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
      <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2.5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium">Mode agen</span>
          <span className="text-xs text-muted-foreground">
            Kalem = hati-hati; Brutal = red team agresif (instruksi + skill red-team).
          </span>
        </div>
        <AgentModeSwitch
          mode={modeFromAdvanced(advanced)}
          onChange={(mode) =>
            onAdvancedChange({ ...advanced, mode: mode === "redteam" ? "redteam" : undefined })
          }
        />
      </div>
      <div className="flex items-center justify-between gap-3 rounded-lg border bg-muted/20 px-3 py-2.5">
        <div className="flex min-w-0 flex-col gap-0.5">
          <span className="text-sm font-medium">Preset izin tool</span>
          <span className="text-xs text-muted-foreground">
            Tanya = selalu konfirmasi; Edit = izinkan baca/edit file otomatis (shell tetap tanya);
            Semua = semua izin tool otomatis.
          </span>
        </div>
        <Select
          value={advanced.permissionPreset ?? "ask"}
          onValueChange={(next) =>
            typeof next === "string" &&
            onAdvancedChange({
              ...advanced,
              permissionPreset:
                next === "allow_edits" || next === "allow_all"
                  ? next
                  : ("ask" as const),
            })
          }
        >
          <SelectTrigger size="sm" className="w-36 shrink-0">
            <SelectValue>
              {advanced.permissionPreset === "allow_edits"
                ? "Izinkan edit"
                : advanced.permissionPreset === "allow_all"
                  ? "Izinkan semua"
                  : "Tanya"}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="ask">Tanya</SelectItem>
              <SelectItem value="allow_edits">Izinkan edit</SelectItem>
              <SelectItem value="allow_all">Izinkan semua</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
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
