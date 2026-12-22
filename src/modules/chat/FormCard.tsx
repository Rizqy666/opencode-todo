import { useState } from "react";
import { ClipboardListIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { FormField, FormInfo } from "@/lib/invoke";

type AnswerValue = string | number | boolean | string[];

function initialValue(field: FormField): AnswerValue {
  if (field.fieldType === "boolean") return field.default === true;
  if (field.fieldType === "multiselect") {
    return Array.isArray(field.default)
      ? field.default.filter((item): item is string => typeof item === "string")
      : [];
  }
  if (field.fieldType === "number" || field.fieldType === "integer") {
    return typeof field.default === "number" ? field.default : "";
  }
  return typeof field.default === "string" ? field.default : "";
}

type FormCardProps = {
  form: FormInfo;
  onSubmit: (answer: Record<string, unknown>) => Promise<void>;
};

export function FormCard({ form, onSubmit }: FormCardProps) {
  const [values, setValues] = useState<Record<string, AnswerValue>>(() =>
    Object.fromEntries(form.fields.map((field) => [field.key, initialValue(field)])),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setValue = (key: string, value: AnswerValue) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const submit = async () => {
    setError(null);
    const answer: Record<string, unknown> = {};
    for (const field of form.fields) {
      const raw = values[field.key];
      if (field.fieldType === "external") continue;
      if (field.required) {
        const empty =
          raw === "" ||
          raw === undefined ||
          (Array.isArray(raw) && raw.length === 0) ||
          (field.fieldType === "boolean" && raw !== true && raw !== false);
        if (empty) {
          setError(`${field.title ?? field.key} wajib diisi.`);
          return;
        }
      }
      if (field.fieldType === "number" || field.fieldType === "integer") {
        if (raw === "" || raw === undefined) continue;
        const numeric = Number(raw);
        if (Number.isNaN(numeric)) {
          setError(`${field.title ?? field.key} harus angka.`);
          return;
        }
        answer[field.key] = field.fieldType === "integer" ? Math.trunc(numeric) : numeric;
      } else if (field.fieldType === "boolean") {
        answer[field.key] = Boolean(raw);
      } else if (field.fieldType === "multiselect") {
        answer[field.key] = Array.isArray(raw) ? raw : [];
      } else {
        answer[field.key] = String(raw ?? "");
      }
    }
    setBusy(true);
    try {
      await onSubmit(answer);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-3 mb-2 flex flex-col gap-3 rounded-lg border border-primary/40 bg-primary/5 px-3 py-3">
      <div className="flex items-center gap-2">
        <ClipboardListIcon className="size-4 shrink-0 text-primary" />
        <span className="text-sm font-medium">{form.title}</span>
      </div>
      <div className="flex flex-col gap-3">
        {form.fields.map((field) => {
          const value = values[field.key];
          return (
            <div key={field.key} className="flex flex-col gap-1.5">
              <span className="text-xs font-medium">
                {field.title ?? field.key}
                {field.required && <span className="text-destructive"> *</span>}
              </span>
              {field.description && (
                <span className="text-[11px] text-muted-foreground">{field.description}</span>
              )}
              {field.fieldType === "boolean" ? (
                <Switch
                  checked={Boolean(value)}
                  onCheckedChange={(next) => setValue(field.key, next)}
                />
              ) : field.fieldType === "multiselect" ? (
                <div className="flex flex-wrap gap-1.5">
                  {field.options.map((option) => {
                    const list = Array.isArray(value) ? value : [];
                    const selected = list.includes(option.value);
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={selected}
                        onClick={() =>
                          setValue(
                            field.key,
                            selected
                              ? list.filter((item) => item !== option.value)
                              : [...list, option.value],
                          )
                        }
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-xs transition-colors focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none",
                          selected
                            ? "border-primary/40 bg-primary/15 text-foreground"
                            : "border-border bg-muted/40 text-muted-foreground hover:bg-muted",
                        )}
                      >
                        {option.label}
                      </button>
                    );
                  })}
                </div>
              ) : field.fieldType === "string" && field.options.length > 0 ? (
                <Select
                  value={String(value ?? "")}
                  onValueChange={(next) => typeof next === "string" && setValue(field.key, next)}
                >
                  <SelectTrigger size="sm" className="w-full max-w-sm">
                    <SelectValue placeholder="Pilih…">
                      {field.options.find((option) => option.value === String(value ?? ""))?.label ??
                        "Pilih…"}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {field.options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
              ) : field.fieldType === "external" ? (
                <span className="text-[11px] break-all text-muted-foreground">
                  Field eksternal dari hop — jawab lewat browser/CLI.
                </span>
              ) : (
                <Input
                  type={
                    field.fieldType === "number" || field.fieldType === "integer"
                      ? "number"
                      : "text"
                  }
                  value={String(value ?? "")}
                  onChange={(event) => setValue(field.key, event.target.value)}
                  className="max-w-md"
                />
              )}
            </div>
          );
        })}
      </div>
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div>
        <Button size="sm" disabled={busy} onClick={() => void submit()}>
          {busy && <Spinner data-icon="inline-start" />}
          Kirim jawaban
        </Button>
      </div>
    </div>
  );
}
