import { useEffect, useState } from "react";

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
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";
import {
  githubTokenClear,
  githubTokenSet,
  githubTokenStatus,
  type GitHubTokenStatus,
} from "@/lib/invoke";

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
          <SelectValue>
            {options.find((option) => option.value === value)?.label ?? value}
          </SelectValue>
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

export function UpdateSettingsCard() {
  const [token, setToken] = useState("");
  const [status, setStatus] = useState<GitHubTokenStatus | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    githubTokenStatus()
      .then((value) => {
        if (active) setStatus(value);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const save = async () => {
    if (token.trim() === "" || busy) return;
    setBusy(true);
    try {
      const next = await githubTokenSet(token.trim());
      setStatus(next);
      setToken("");
      toast.add({
        title: "Token GitHub tersimpan",
        description: "Auto-update siap dipakai untuk repo private.",
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Token gagal disimpan", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  const clear = async () => {
    setBusy(true);
    try {
      setStatus(await githubTokenClear());
      toast.add({ title: "Token GitHub dihapus", type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal hapus token", description: String(err), type: "error" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pembaruan & GitHub</CardTitle>
        <CardDescription>
          Token GitHub (fine-grained PAT, izin Contents: Read-only) dipakai untuk mengecek dan
          mengunduh pembaruan dari repo private. Token disimpan di SQLite lokal, tidak ditampilkan
          balik ke UI.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <Badge variant={status?.configured ? "default" : "secondary"}>
            {status?.configured
              ? `Token tersimpan (${status.masked ?? "…"})`
              : "Token belum diatur"}
          </Badge>
          {status?.configured && (
            <Button variant="outline" size="sm" disabled={busy} onClick={() => void clear()}>
              Hapus token
            </Button>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Input
            type="password"
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="github_pat_... atau ghp_..."
            autoComplete="off"
            className="max-w-md"
          />
          <Button size="sm" disabled={busy || token.trim() === ""} onClick={() => void save()}>
            Simpan token
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
