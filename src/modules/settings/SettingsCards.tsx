import { useEffect, useState } from "react";
import { PlusIcon } from "lucide-react";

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
import { Skeleton } from "@/components/ui/skeleton";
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

function DefaultPicker({
  title,
  description,
  options,
  value,
  onChange,
}: {
  title: string;
  description: string;
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState("");
  const all = Array.from(new Set([...options, ...value]));

  const toggle = (item: string) => {
    onChange(value.includes(item) ? value.filter((v) => v !== item) : [...value, item]);
  };

  const addCustom = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (!value.includes(trimmed)) onChange([...value, trimmed]);
    setDraft("");
  };

  return (
    <div className="flex flex-col gap-2.5 rounded-lg border p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="text-sm font-medium">{title}</span>
          <span className="text-[11px] text-muted-foreground">{description}</span>
        </div>
        <Badge variant="secondary" className="shrink-0">
          {value.length} dipilih
        </Badge>
      </div>

      {all.length === 0 ? (
        <p className="py-2 text-xs text-muted-foreground">
          Belum ada item terdeteksi. Tambah manual di bawah.
        </p>
      ) : (
        <div className="flex max-h-44 flex-col gap-1 overflow-y-auto pr-1">
          {all.map((item) => {
            const enabled = value.includes(item);
            return (
              <div
                key={item}
                className="flex items-center justify-between gap-3 rounded-md border bg-muted/10 px-2.5 py-1.5"
              >
                <span className="min-w-0 flex-1 truncate font-mono text-xs">{item}</span>
                <Badge variant={enabled ? "default" : "secondary"} className="shrink-0 text-[10px]">
                  {enabled ? "aktif" : "nonaktif"}
                </Badge>
                <Switch checked={enabled} onCheckedChange={() => toggle(item)} />
              </div>
            );
          })}
        </div>
      )}

      <div className="flex items-center gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustom();
            }
          }}
          placeholder="Tambah manual (mis. nama MCP / skill id)"
          className="h-8 text-xs"
        />
        <Button type="button" variant="outline" size="sm" onClick={addCustom}>
          <PlusIcon data-icon="inline-start" />
          Tambah
        </Button>
      </div>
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
      <CardContent>
        {extensions === null ? (
          <div className="flex flex-col gap-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            <DefaultPicker
              title="MCP server"
              description="Server MCP yang aktif untuk ruang kerja baru."
              options={mcpOptions}
              value={settings.defaultMcp}
              onChange={(next) => setSetting("defaultMcp", next)}
            />
            <DefaultPicker
              title="Skill"
              description="Skill yang dilampirkan otomatis ke prompt ruang kerja."
              options={skillOptions}
              value={settings.defaultSkills}
              onChange={(next) => setSetting("defaultSkills", next)}
            />
            <DefaultPicker
              title="Plugin"
              description="Plugin config yang dipakai ruang kerja baru."
              options={pluginOptions}
              value={settings.defaultPlugins}
              onChange={(next) => setSetting("defaultPlugins", next)}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
