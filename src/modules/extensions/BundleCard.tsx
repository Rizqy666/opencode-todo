import type { ReactNode } from "react";
import { CopyIcon, PackageIcon, PencilIcon, PlayIcon, Trash2Icon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import type { SkillBundle } from "@/lib/invoke";

type BundleCardProps = {
  bundle: SkillBundle;
  busy: boolean;
  disabled: boolean;
  onApply: () => void;
  onDuplicate: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

function Chip({ children }: { children: ReactNode }) {
  return (
    <span className="rounded-full border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
      {children}
    </span>
  );
}

export function BundleCard({
  bundle,
  busy,
  disabled,
  onApply,
  onDuplicate,
  onEdit,
  onDelete,
}: BundleCardProps) {
  const empty =
    bundle.skills.length === 0 && bundle.mcp.length === 0 && bundle.plugins.length === 0;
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
          {bundle.skills.map((item) => (
            <Chip key={`skill-${item.skillId}`}>skill: {item.skillId}</Chip>
          ))}
          {bundle.mcp.map((item) => (
            <Chip key={`mcp-${item.name}`}>mcp: {item.name}</Chip>
          ))}
          {bundle.plugins.map((item) => (
            <Chip key={`plugin-${item}`}>plugin: {item}</Chip>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
