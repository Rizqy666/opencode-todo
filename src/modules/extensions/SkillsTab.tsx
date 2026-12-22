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
import { ListToolbar } from "./ListToolbar";
import { useListPager } from "./useListPager";

type SkillsTabProps = {
  skills: SkillInfo[];
  onChanged: () => Promise<void>;
  onRestart: () => void;
};

const searchText = (skill: SkillInfo) =>
  `${skill.name} ${skill.id} ${skill.description ?? ""} ${skill.enabled ? "aktif" : "nonaktif"}`;

export function SkillsTab({ skills, onChanged, onRestart }: SkillsTabProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const pager = useListPager(skills, searchText);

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
    <div className="flex flex-col gap-3">
      <ListToolbar
        query={pager.query}
        onQueryChange={pager.setQuery}
        placeholder="Cari skill (nama, id, deskripsi)…"
        page={pager.page}
        pageCount={pager.pageCount}
        filteredCount={pager.filteredCount}
        total={pager.total}
        onPageChange={pager.setPage}
      />
      {pager.filteredCount === 0 ? (
        <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
          Tidak ada skill yang cocok.
        </p>
      ) : (
        <div className="flex flex-col gap-2">
          {pager.paged.map((skill) => (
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
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {skill.description}
                    </p>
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
      )}
    </div>
  );
}