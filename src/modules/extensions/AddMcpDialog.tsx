import { useState } from "react";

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
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { addMcp } from "@/lib/invoke";

type AddMcpDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdded: () => Promise<void>;
  onRestart: () => void;
};

function parseLines(value: string): string[] {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== "");
}

export function AddMcpDialog({ open, onOpenChange, onAdded, onRestart }: AddMcpDialogProps) {
  const [mode, setMode] = useState<"remote" | "local">("remote");
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [headers, setHeaders] = useState("");
  const [command, setCommand] = useState("");
  const [env, setEnv] = useState("");
  const [saving, setSaving] = useState(false);

  const reset = () => {
    setName("");
    setUrl("");
    setHeaders("");
    setCommand("");
    setEnv("");
  };

  const submit = async () => {
    const trimmed = name.trim();
    if (trimmed === "") {
      toast.add({ title: "Nama MCP wajib diisi", type: "error" });
      return;
    }
    setSaving(true);
    try {
      const message = await addMcp({
        name: trimmed,
        url: mode === "remote" ? url.trim() : undefined,
        command: mode === "local" ? parseLines(command) : undefined,
        env: mode === "local" ? parseLines(env) : undefined,
        headers: mode === "remote" ? parseLines(headers) : undefined,
      });
      toast.add({ title: "MCP ditambahkan", description: message, type: "success" });
      reset();
      onOpenChange(false);
      await onAdded();
      onRestart();
    } catch (err: unknown) {
      toast.add({ title: "Gagal tambah MCP", description: String(err), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Tambah server MCP</DialogTitle>
          <DialogDescription>
            Ditulis ke config global lewat <code>opencode-hop mcp add --global</code>. Aktif setelah
            service hop di-restart.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="mcp-name">Nama</Label>
            <Input
              id="mcp-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="mis. github-mcp"
              autoComplete="off"
            />
          </div>

          <div className="flex gap-2">
            <Button
              type="button"
              size="sm"
              variant={mode === "remote" ? "default" : "outline"}
              onClick={() => setMode("remote")}
            >
              Remote (URL)
            </Button>
            <Button
              type="button"
              size="sm"
              variant={mode === "local" ? "default" : "outline"}
              onClick={() => setMode("local")}
            >
              Lokal (command)
            </Button>
          </div>

          {mode === "remote" ? (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mcp-url">URL</Label>
                <Input
                  id="mcp-url"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  placeholder="https://contoh.dev/mcp"
                  autoComplete="off"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mcp-headers">Header (opsional, satu key=value per baris)</Label>
                <Textarea
                  id="mcp-headers"
                  value={headers}
                  onChange={(e) => setHeaders(e.target.value)}
                  placeholder="Authorization=Bearer ..."
                  rows={2}
                />
              </div>
            </>
          ) : (
            <>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mcp-command">
                  Command (satu argumen per baris, baris pertama = program)
                </Label>
                <Textarea
                  id="mcp-command"
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder={"npx\n-y\n@modelcontextprotocol/server-filesystem\nD:/data"}
                  rows={4}
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="mcp-env">Env (opsional, satu key=value per baris)</Label>
                <Textarea
                  id="mcp-env"
                  value={env}
                  onChange={(e) => setEnv(e.target.value)}
                  placeholder="API_KEY=..."
                  rows={2}
                />
              </div>
            </>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={saving}>
            Batal
          </Button>
          <Button onClick={() => void submit()} disabled={saving}>
            {saving && <Spinner data-icon="inline-start" />}
            Tambah
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
