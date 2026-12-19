import { CopyIcon, PackageIcon, PencilIcon, PlayIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import type { ExtensionsStatus, SkillBundle } from "@/lib/invoke";
import { cn } from "@/lib/utils";

type BundleCardProps = {
  bundle: SkillBundle;
  extensions: ExtensionsStatus;
  busy: boolean;
  disabled: boolean;
  toggling: string | null;
  onApply: () => void;
  onDuplicate: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onToggleSkill: (id: string, enabled: boolean) => void;
  onToggleMcp: (name: string, connect: boolean) => void;
  onTogglePlugin: (pkg: string, enabled: boolean) => void;
};

type ToggleChipProps = {
  label: string;
  active: boolean;
  available: boolean;
  busy: boolean;
  onToggle: () => void;
};

function ToggleChip({ label, active, available, busy, onToggle }: ToggleChipProps) {
  const title = !available
    ? "Belum terpasang/terdaftar"
    : active
      ? "Aktif — klik untuk nonaktifkan"
      : "Nonaktif — klik untuk aktifkan";
  return (
    <button
      type="button"
      disabled={!available || busy}
      aria-pressed={active}
      title={title}
      onClick={onToggle}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-mono text-[11px] transition-colors disabled:cursor-not-allowed disabled:opacity-55",
        active
          ? "border-primary/40 bg-primary/15 text-foreground"
          : "border-border bg-muted/40 text-muted-foreground hover:bg-muted",
      )}
    >
      {busy ? (
        <Spinner className="size-2.5" />
      ) : (
        <span
          className={cn("size-1.5 rounded-full", active ? "bg-primary" : "bg-muted-foreground/40")}
        />
      )}
      {label}
      <span className="font-sans text-[10px] text-muted-foreground">
        {!available ? "belum ada" : active ? "on" : "off"}
      </span>
    </button>
  );
}

export function BundleCard({
  bundle,
  extensions,
  busy,
  disabled,
  toggling,
  onApply,
  onDuplicate,
  onEdit,
  onDelete,
  onToggleSkill,
  onToggleMcp,
  onTogglePlugin,
}: BundleCardProps) {
  const empty =
    bundle.skills.length === 0 && bundle.mcp.length === 0 && bundle.plugins.length === 0;
  const skillState = (id: string) => extensions.skills.find((skill) => skill.id === id);
  const mcpState = (name: string) => extensions.mcp.find((server) => server.name === name);
  const pluginState = (pkg: string) => extensions.pluginConfig.find((item) => item.package === pkg);

  return (
    <Card size="sm">
      <CardContent className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="flex items-center gap-2 text-sm font-medium">
              <PackageIcon className="size-3.5 text-muted-foreground" />
              {bundle.name}
              <Badge variant={bundle.builtin ? "secondary" : "default"}>
                {bundle.builtin ? "Bawaan" : "Custom"}
              </Badge>
            </span>
            {bundle.description && (
              <span className="text-xs text-muted-foreground">{bundle.description}</span>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" size="sm" disabled={disabled} onClick={onApply}>
              {busy ? <Spinner data-icon="inline-start" /> : <PlayIcon data-icon="inline-start" />}
              Pasang
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={onDuplicate}>
              <CopyIcon data-icon="inline-start" />
              Duplikat
            </Button>
            {!bundle.builtin && (
              <>
                <Button type="button" size="sm" variant="outline" onClick={onEdit}>
                  <PencilIcon data-icon="inline-start" />
                  Edit
                </Button>
                <Button type="button" size="sm" variant="outline" onClick={onDelete}>
                  <Trash2Icon data-icon="inline-start" />
                  Hapus
                </Button>
              </>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {empty && <span className="text-[11px] text-muted-foreground">Paket kosong.</span>}
          {bundle.skills.map((item) => {
            const state = skillState(item.skillId);
            return (
              <ToggleChip
                key={`skill-${item.skillId}`}
                label={`skill: ${item.skillId}`}
                active={Boolean(state?.enabled)}
                available={Boolean(state)}
                busy={toggling === `skill:${item.skillId}`}
                onToggle={() => onToggleSkill(item.skillId, !state?.enabled)}
              />
            );
          })}
          {bundle.mcp.map((item) => {
            const state = mcpState(item.name);
            return (
              <ToggleChip
                key={`mcp-${item.name}`}
                label={`mcp: ${item.name}`}
                active={Boolean(state?.connected)}
                available={Boolean(state)}
                busy={toggling === `mcp:${item.name}`}
                onToggle={() => onToggleMcp(item.name, !state?.connected)}
              />
            );
          })}
          {bundle.plugins.map((pkg) => {
            const state = pluginState(pkg);
            return (
              <ToggleChip
                key={`plugin-${pkg}`}
                label={`plugin: ${pkg}`}
                active={Boolean(state?.enabled)}
                available={Boolean(state)}
                busy={toggling === `plugin:${pkg}`}
                onToggle={() => onTogglePlugin(pkg, !state?.enabled)}
              />
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
