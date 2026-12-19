import { useState } from "react";
import { PlusIcon, SearchIcon, XIcon } from "lucide-react";

import { MultiSelectField } from "@/components/MultiSelectField";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { searchSkillsSh, type BundleSkill, type SkillsShResult } from "@/lib/invoke";

type BundleSkillPickerProps = {
  skills: BundleSkill[];
  installedOptions: string[];
  onChange: (next: BundleSkill[]) => void;
};

export function BundleSkillPicker({ skills, installedOptions, onChange }: BundleSkillPickerProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SkillsShResult[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const localSelected = skills.filter((item) => !item.source).map((item) => item.skillId);

  const setLocalSkills = (ids: string[]) => {
    const remote = skills.filter((item) => Boolean(item.source));
    const local = ids
      .filter((id) => !remote.some((item) => item.skillId === id))
      .map((id) => ({ skillId: id, source: "" }));
    onChange([...remote, ...local]);
  };

  const addRemoteSkill = (item: SkillsShResult) => {
    if (skills.some((entry) => entry.skillId === item.skillId)) return;
    onChange([...skills, { skillId: item.skillId, source: item.source }]);
  };

  const removeSkill = (skillId: string) => {
    onChange(skills.filter((item) => item.skillId !== skillId));
  };

  const search = async () => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setSearching(true);
    try {
      setResults(await searchSkillsSh(trimmed, 6));
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-medium">Skill di paket ({skills.length})</span>
        <div className="flex flex-wrap gap-1.5">
          {skills.length === 0 && (
            <span className="text-[11px] text-muted-foreground">Belum ada skill dipilih.</span>
          )}
          {skills.map((item) => (
            <span
              key={item.skillId}
              className="inline-flex items-center gap-1 rounded-full border border-primary/40 bg-primary/15 px-2 py-0.5 font-mono text-[11px]"
            >
              {item.skillId}
              {item.source && <span className="text-muted-foreground">@{item.source}</span>}
              <button
                type="button"
                aria-label={`Hapus ${item.skillId}`}
                onClick={() => removeSkill(item.skillId)}
              >
                <XIcon className="size-3" />
              </button>
            </span>
          ))}
        </div>
      </div>

      <MultiSelectField
        label="Dari skill terinstal"
        options={installedOptions}
        value={localSelected}
        onChange={setLocalSkills}
      />

      <div className="flex flex-col gap-2 rounded-lg border border-dashed p-2.5">
        <div className="flex gap-2">
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                void search();
              }
            }}
            placeholder="Cari skill di skills.sh…"
          />
          <Button
            type="button"
            variant="outline"
            disabled={searching || query.trim().length < 2}
            onClick={() => void search()}
          >
            {searching ? (
              <Spinner data-icon="inline-start" />
            ) : (
              <SearchIcon data-icon="inline-start" />
            )}
            Cari
          </Button>
        </div>
        {error && <p className="text-xs text-destructive">{error}</p>}
        {results?.length === 0 && (
          <span className="text-[11px] text-muted-foreground">Tidak ada hasil.</span>
        )}
        {results?.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 text-xs">
            <span className="truncate">
              {item.name}{" "}
              <span className="text-muted-foreground">
                · {item.source} · {item.installs.toLocaleString("id-ID")}
              </span>
            </span>
            <Button type="button" size="sm" variant="outline" onClick={() => addRemoteSkill(item)}>
              <PlusIcon data-icon="inline-start" />
              Tambah
            </Button>
          </div>
        ))}
      </div>
    </div>
  );
}
