import { useEffect, useState } from "react";

import { MultiSelectField } from "@/components/MultiSelectField";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { getExtensionsStatus, type ExtensionsStatus } from "@/lib/invoke";
import { setSetting, useAppSettings } from "@/lib/settings";

export function SwitchRow({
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
    <div className="flex items-start justify-between gap-4 py-2.5">
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm font-medium">{label}</span>
        <span className="text-xs text-muted-foreground">{description}</span>
      </div>
      <Switch checked={checked} onCheckedChange={(next) => onChange(next)} />
    </div>
  );
}

export function BlockSelectRow({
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
    <div className="flex items-center justify-between gap-4 rounded-lg border bg-muted/20 px-3 py-2.5">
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

export function WorkspaceDefaultsCard() {
  const settings = useAppSettings();
  const [extensions, setExtensions] = useState<ExtensionsStatus | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      getExtensionsStatus()
        .then((status) => {
          if (active) setExtensions(status);
        })
        .catch(() => {});
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const mcpOptions = extensions?.mcp.map((server) => server.name) ?? [];
  const skillOptions = extensions?.skills.map((skill) => skill.id) ?? [];
  const pluginOptions = Array.from(
    new Set([
      ...(extensions?.pluginConfig.map((item) => item.package) ?? []),
      ...(extensions?.plugins.map((item) => item.id) ?? []),
    ]),
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Default ruang kerja</CardTitle>
        <CardDescription>
          Dipakai otomatis saat membuat ruang kerja baru di Chat. Tiap ruang kerja tetap bisa
          menimpanya lewat bagian Lanjutan.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <MultiSelectField
          label="MCP server default"
          options={mcpOptions}
          value={settings.defaultMcp}
          onChange={(next) => setSetting("defaultMcp", next)}
        />
        <MultiSelectField
          label="Skill default"
          options={skillOptions}
          value={settings.defaultSkills}
          onChange={(next) => setSetting("defaultSkills", next)}
        />
        <MultiSelectField
          label="Plugin default"
          options={pluginOptions}
          value={settings.defaultPlugins}
          onChange={(next) => setSetting("defaultPlugins", next)}
        />
      </CardContent>
    </Card>
  );
}
