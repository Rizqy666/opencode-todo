import { useState } from "react";
import { SparklesIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { toggleSkill, type SkillInfo } from "@/lib/invoke";

type SkillsTabProps = {
  skills: SkillInfo[];
  onChanged: () => Promise<void>;
  onRestart: () => void;
};

export function SkillsTab({ skills, onChanged, onRestart }: SkillsTabProps) {
  const [busy, setBusy] = useState<string | null>(null);

  const onToggle = async (id: string, enabled: boolean) => {
    setBusy(id);
    try {
      await toggleSkill(id, enabled);
      await onChanged();
      onRestart();
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah skill", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  if (skills.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <SparklesIcon />
          </EmptyMedia>
          <EmptyTitle>Belum ada skill</EmptyTitle>
          <EmptyDescription>Folder skills di config masih kosong.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      {skills.map((skill) => (
        <Card key={skill.id} size="sm">
          <CardContent className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-medium">{skill.name}</span>
                <Badge variant={skill.enabled ? "default" : "secondary"}>
                  {skill.enabled ? "aktif" : "nonaktif"}
                </Badge>
                <span className="font-mono text-[11px] text-muted-foreground">{skill.id}</span>
              </div>
              {skill.description && (
                <p className="line-clamp-2 text-xs text-muted-foreground">{skill.description}</p>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              disabled={busy === skill.id}
              onClick={() => void onToggle(skill.id, !skill.enabled)}
            >
              {busy === skill.id && <Spinner data-icon="inline-start" />}
              {skill.enabled ? "Nonaktifkan" : "Aktifkan"}
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
