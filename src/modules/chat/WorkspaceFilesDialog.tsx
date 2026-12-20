import { useCallback, useEffect, useState } from "react";
import { ArrowUpIcon, FileIcon, FolderIcon, RefreshCwIcon, SaveIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Spinner } from "@/components/ui/spinner";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import {
  filesList,
  filesRead,
  filesWrite,
  type FileEntry,
  type FileListing,
} from "@/lib/invoke";
import { cn } from "@/lib/utils";

type WorkspaceFilesDialogProps = {
  open: boolean;
  directory: string;
  onClose: () => void;
};

export function WorkspaceFilesDialog({ open, directory, onClose }: WorkspaceFilesDialogProps) {
  const [path, setPath] = useState("");
  const [listing, setListing] = useState<FileListing | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [original, setOriginal] = useState("");
  const [fileInfo, setFileInfo] = useState<string>("");
  const [saving, setSaving] = useState(false);

  const loadDir = useCallback(
    async (nextPath: string) => {
      if (!directory) return;
      setLoading(true);
      try {
        const result = await filesList(directory, nextPath);
        setListing(result);
        setPath(result.path);
        setError(null);
      } catch (err: unknown) {
        setError(String(err));
      } finally {
        setLoading(false);
      }
    },
    [directory],
  );

  useEffect(() => {
    if (!open) return undefined;
    const timer = window.setTimeout(() => {
      setSelected(null);
      setContent("");
      setOriginal("");
      setFileInfo("");
      void loadDir("");
    }, 0);
    return () => window.clearTimeout(timer);
  }, [open, directory, loadDir]);

  const openFile = async (entry: FileEntry) => {
    if (entry.isDir) {
      setSelected(null);
      await loadDir(entry.path);
      return;
    }
    try {
      const file = await filesRead(directory, entry.path);
      setSelected(entry.path);
      setContent(file.content);
      setOriginal(file.content);
      setFileInfo(`${file.size} B${file.truncated ? " · terpotong" : ""}`);
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    }
  };

  const save = async () => {
    if (!selected || saving) return;
    setSaving(true);
    try {
      await filesWrite(directory, selected, content);
      setOriginal(content);
      toast.add({ title: "File disimpan", description: selected, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Gagal menyimpan", description: String(err), type: "error" });
    } finally {
      setSaving(false);
    }
  };

  const parentPath = path.includes("/") ? path.slice(0, path.lastIndexOf("/")) : "";
  const dirty = selected !== null && content !== original;

  return (
    <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
      <DialogContent className="max-h-[88vh] overflow-hidden sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>Berkas workspace</DialogTitle>
          <DialogDescription className="truncate font-mono text-[11px]">{directory}</DialogDescription>
        </DialogHeader>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex min-h-0 flex-1 flex-col gap-3 sm:h-[64vh] sm:flex-row">
          <div className="flex max-h-44 w-full shrink-0 flex-col gap-1.5 sm:max-h-none sm:w-60">
            <div className="flex items-center gap-1">
              <Button
                size="icon-sm"
                variant="outline"
                disabled={path === ""}
                onClick={() => void loadDir(parentPath)}
                title="Naik satu folder"
              >
                <ArrowUpIcon />
              </Button>
              <span className="min-w-0 flex-1 truncate font-mono text-[11px] text-muted-foreground">
                /{path}
              </span>
              <Button size="icon-sm" variant="outline" onClick={() => void loadDir(path)} title="Muat ulang">
                <RefreshCwIcon />
              </Button>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto rounded-lg border p-1">
              {loading && <Spinner className="m-3" />}
              {listing?.entries.map((entry) => (
                <button
                  key={entry.path}
                  type="button"
                  onClick={() => void openFile(entry)}
                  className={cn(
                    "flex w-full items-center gap-1.5 rounded-md px-2 py-1 text-left text-xs hover:bg-muted",
                    selected === entry.path && "bg-primary/10",
                  )}
                >
                  {entry.isDir ? (
                    <FolderIcon className="size-3.5 shrink-0 text-amber-500" />
                  ) : (
                    <FileIcon className="size-3.5 shrink-0 text-muted-foreground" />
                  )}
                  <span className="truncate">{entry.name}</span>
                </button>
              ))}
              {listing && listing.entries.length === 0 && !loading && (
                <p className="p-3 text-xs text-muted-foreground">Folder kosong.</p>
              )}
              {listing?.truncated && (
                <p className="p-2 text-[10px] text-muted-foreground">Daftar dipotong (500 entri).</p>
              )}
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-mono text-xs">
                {selected ?? "Pilih file untuk diedit"}
              </span>
              <span className="text-[10px] text-muted-foreground">{fileInfo}</span>
              <Button
                size="sm"
                disabled={!dirty || saving}
                onClick={() => void save()}
              >
                {saving ? <Spinner data-icon="inline-start" /> : <SaveIcon data-icon="inline-start" />}
                Simpan
              </Button>
            </div>
            <Textarea
              value={content}
              onChange={(event) => setContent(event.target.value)}
              disabled={selected === null}
              spellCheck={false}
              className="min-h-40 flex-1 resize-none font-mono text-xs sm:min-h-0"
              placeholder="Pilih file di kiri…"
            />
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
