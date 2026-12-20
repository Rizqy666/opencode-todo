import { useState } from "react";
import { FileUpIcon, PlusIcon, ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import { pickFile } from "@/lib/dialog";
import { auditFile, importConfigFile, importSkillFile, type FileAudit } from "@/lib/invoke";

type DefaultPickerProps = {
  kind: "mcp" | "skills" | "plugins";
  title: string;
  description: string;
  options: string[];
  value: string[];
  onChange: (next: string[]) => void;
};

const UPLOAD_HINT: Record<DefaultPickerProps["kind"], string> = {
  mcp: "Upload JSON definisi MCP ({ nama: { command/url } } atau { mcp: {...} })",
  skills: "Upload file skill markdown (SKILL.md)",
  plugins: "Upload JSON plugin (array package atau { plugins: [...] })",
};

export function DefaultPicker({
  kind,
  title,
  description,
  options,
  value,
  onChange,
}: DefaultPickerProps) {
  const [draft, setDraft] = useState("");
  const [audit, setAudit] = useState<FileAudit | null>(null);
  const [auditOpen, setAuditOpen] = useState(false);
  const [checking, setChecking] = useState(false);
  const [importing, setImporting] = useState(false);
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

  const upload = async () => {
    const path = await pickFile(`Pilih file ${title}`, kind === "skills" ? ["md"] : ["json"]);
    if (!path) return;
    setChecking(true);
    try {
      const result = await auditFile(path);
      setAudit(result);
      setAuditOpen(true);
    } catch (err: unknown) {
      toast.add({ title: "Audit file gagal", description: String(err), type: "error" });
    } finally {
      setChecking(false);
    }
  };

  const confirmImport = async () => {
    if (!audit || !audit.safe) return;
    setImporting(true);
    try {
      if (kind === "skills") {
        const id = await importSkillFile(audit.path);
        if (!value.includes(id)) onChange([...value, id]);
        toast.add({ title: "Skill diimpor", description: id, type: "success" });
      } else {
        const names = await importConfigFile(audit.path, kind === "mcp" ? "mcp" : "plugins");
        onChange(Array.from(new Set([...value, ...names])));
        toast.add({
          title: kind === "mcp" ? "MCP diimpor" : "Plugin diimpor",
          description: names.join(", "),
          type: "success",
        });
      }
      setAuditOpen(false);
      setAudit(null);
    } catch (err: unknown) {
      toast.add({ title: "Impor gagal", description: String(err), type: "error" });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="flex min-w-0 flex-col gap-2.5 rounded-lg border p-3">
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
          Belum ada item terdeteksi. Tambah manual atau upload file di bawah.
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

      <div className="flex min-w-0 items-center gap-2">
        <Input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustom();
            }
          }}
          placeholder="Tambah manual (nama MCP / skill id)"
          className="h-8 min-w-0 flex-1 text-xs"
        />
        <Button type="button" variant="outline" size="sm" onClick={addCustom}>
          <PlusIcon data-icon="inline-start" />
          Tambah
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={checking}
          onClick={() => void upload()}
          title={UPLOAD_HINT[kind]}
        >
          {checking ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <FileUpIcon data-icon="inline-start" />
          )}
          Upload file
        </Button>
        <span className="text-[11px] text-muted-foreground">{UPLOAD_HINT[kind]}</span>
      </div>

      <Dialog open={auditOpen} onOpenChange={setAuditOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Audit file sebelum diimpor</DialogTitle>
            <DialogDescription className="break-all">
              {audit?.name} · {audit?.kindGuess} · {Math.round((audit?.size ?? 0) / 1024)} KB
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {audit?.safe ? (
              <div className="flex items-center gap-2 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-400">
                <ShieldCheckIcon className="size-4 shrink-0" />
                Lolos audit: tidak ditemukan pola berbahaya.
              </div>
            ) : (
              <div className="flex flex-col gap-1 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                <span className="flex items-center gap-2 font-medium">
                  <ShieldAlertIcon className="size-4 shrink-0" />
                  Tidak lolos audit — impor diblokir
                </span>
                <ul className="list-disc pl-5">
                  {(audit?.findings ?? []).map((finding) => (
                    <li key={finding}>{finding}</li>
                  ))}
                </ul>
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              File dibaca sebagai teks (maks 2 MB, tanpa biner) dan dipindai pola berbahaya:
              perintah hapus, pipe ke shell, eval/eksekusi process, registry/task, prompt injection,
              URL http.
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAuditOpen(false)} disabled={importing}>
              Batal
            </Button>
            <Button disabled={!audit?.safe || importing} onClick={() => void confirmImport()}>
              {importing && <Spinner data-icon="inline-start" />}
              Impor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
