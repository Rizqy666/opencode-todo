import { useState } from "react";
import { PlusIcon, XIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type MultiSelectFieldProps = {
  label: string;
  description?: string;
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
};

export function MultiSelectField({
  label,
  description,
  options,
  value,
  onChange,
  placeholder = "Tambah manual lalu Enter…",
}: MultiSelectFieldProps) {
  const [draft, setDraft] = useState("");
  const allOptions = Array.from(new Set([...options, ...value]));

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
    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-medium">{label}</span>
      {description && <span className="text-[11px] text-muted-foreground">{description}</span>}
      <div className="flex flex-wrap gap-1.5">
        {allOptions.length === 0 && (
          <span className="text-[11px] text-muted-foreground">Belum ada opsi.</span>
        )}
        {allOptions.map((item) => {
          const selected = value.includes(item);
          return (
            <button
              key={item}
              type="button"
              onClick={() => toggle(item)}
              aria-pressed={selected}
              className={cn(
                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[11px] transition-colors",
                selected
                  ? "border-primary/40 bg-primary/15 text-foreground"
                  : "border-border bg-muted/40 text-muted-foreground hover:bg-muted",
              )}
            >
              {selected && <XIcon className="size-2.5" />}
              {item}
            </button>
          );
        })}
      </div>
      <div className="flex items-center gap-1.5">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustom();
            }
          }}
          placeholder={placeholder}
          className="h-7 max-w-64 text-xs"
        />
        <button
          type="button"
          onClick={addCustom}
          className="inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] text-muted-foreground hover:bg-muted"
        >
          <PlusIcon className="size-3" />
          Tambah
        </button>
        {value.length > 0 && (
          <button
            type="button"
            onClick={() => onChange([])}
            className="text-[11px] text-muted-foreground hover:text-destructive"
          >
            Kosongkan
          </button>
        )}
      </div>
      {value.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {value.map((item) => (
            <Badge key={item} variant="secondary" className="font-mono text-[10px]">
              {item}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
