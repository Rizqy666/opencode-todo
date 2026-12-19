import { useEffect, useState } from "react";
import { relaunch } from "@tauri-apps/plugin-process";
import { check } from "@tauri-apps/plugin-updater";
import {
  CheckIcon,
  CopyIcon,
  GitBranchIcon,
  LayersIcon,
  MessageSquareIcon,
  PuzzleIcon,
  ServerIcon,
  SparklesIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";
import { backupExport, backupImport, checkUpdate, getAppInfo, isTauri } from "@/lib/invoke";
import { CHANGELOG } from "@/data/changelog";
import appIcon from "@/assets/app-icon.svg";

const REPO_URL = "https://github.com/Rizqy666/opencode-todo";
const FEATURES = [
  {
    icon: MessageSquareIcon,
    title: "Chat + riwayat",
    text: "Sesi hop, antrean pesan, slash command, lampiran.",
  },
  {
    icon: LayersIcon,
    title: "Kanban todo",
    text: "Antrean tugas per workspace, dieksekusi hop berurutan.",
  },
  {
    icon: ServerIcon,
    title: "Service & farm",
    text: "Kontrol service, pool akun, guard, dan runner farm.",
  },
  {
    icon: PuzzleIcon,
    title: "Extensions",
    text: "Skill, MCP, dan plugin bisa dinyalakan sesuai kebutuhan.",
  },
];

type AboutDialogProps = {
  open: boolean;
  onClose: () => void;
};

export function AboutDialog({ open, onClose }: AboutDialogProps) {
  const [version, setVersion] = useState("0.5.0");
  const [changelogOpen, setChangelogOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState("");
  const [importing, setImporting] = useState(false);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [includeChat, setIncludeChat] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [confirmImport, setConfirmImport] = useState(false);

  const runUpdateCheck = async () => {
    setCheckingUpdate(true);
    try {
      const update = await check();
      if (update) {
        toast.add({
          title: `Memasang pembaruan v${update.version}`,
          description: update.body?.slice(0, 160) ?? "Mengunduh dan memasang…",
          type: "default",
        });
        await update.downloadAndInstall(() => {});
        toast.add({
          title: "Pembaruan terpasang",
          description: "Memulai ulang aplikasi…",
          type: "success",
        });
        await relaunch();
        return;
      }
      const result = await checkUpdate();
      toast.add({
        title: result.hasUpdate ? `Versi baru ${result.latest}` : "Sudah versi terbaru",
        description: result.message,
        type: result.hasUpdate ? "success" : "default",
      });
    } catch (err: unknown) {
      try {
        const result = await checkUpdate();
        toast.add({
          title: result.hasUpdate ? `Versi baru ${result.latest}` : "Sudah versi terbaru",
          description: result.message,
          type: result.hasUpdate ? "success" : "default",
        });
      } catch (fallbackErr: unknown) {
        toast.add({
          title: "Cek pembaruan gagal",
          description: String(fallbackErr ?? err),
          type: "error",
        });
      }
    } finally {
      setCheckingUpdate(false);
    }
  };

  useEffect(() => {
    if (!open || !isTauri()) return;
    getAppInfo()
      .then((info) => setVersion(info.version))
      .catch(() => {});
  }, [open]);

  const copyRepo = async () => {
    try {
      await navigator.clipboard.writeText(REPO_URL);
      setCopied(true);
      toast.add({ title: "URL repo disalin", type: "success" });
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.add({ title: "Gagal menyalin", description: REPO_URL, type: "error" });
    }
  };

  const exportBackup = async () => {
    setExporting(true);
    try {
      const payload = await backupExport(includeChat);
      await navigator.clipboard.writeText(payload);
      toast.add({
        title: "Backup disalin",
        description: `${(payload.length / 1024).toFixed(0)} KB JSON${
          includeChat ? " (termasuk chat hop)" : " (tanpa chat)"
        }.`,
        type: "success",
      });
      setExportOpen(false);
    } catch (err: unknown) {
      toast.add({ title: "Export gagal", description: String(err), type: "error" });
    } finally {
      setExporting(false);
    }
  };

  const runImport = async () => {
    if (importText.trim() === "") return;
    setImporting(true);
    try {
      const summary = await backupImport(importText);
      toast.add({ title: "Backup dipulihkan", description: summary, type: "success" });
      setImportOpen(false);
      setImportText("");
    } catch (err: unknown) {
      toast.add({ title: "Import gagal", description: String(err), type: "error" });
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => (next ? undefined : onClose())}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader className="items-center text-center">
            <img
              src={appIcon}
              alt="opencode-todo"
              className="size-16 rounded-2xl ring-1 ring-foreground/10"
            />
            <DialogTitle className="mt-2 flex items-center gap-2 text-xl">
              opencode-todo
              <Badge variant="outline">v{version}</Badge>
            </DialogTitle>
            <DialogDescription className="max-w-md text-balance">
              Desktop modular untuk opencode-hop — chat, todo kanban, kontrol service, farm, dan
              extensions dalam satu tempat. Cepat, ringan, lokal.
            </DialogDescription>
          </DialogHeader>

          <Separator />

          <div className="grid gap-2 sm:grid-cols-2">
            {FEATURES.map((feature) => (
              <div key={feature.title} className="flex gap-2.5 rounded-lg border bg-muted/30 p-3">
                <feature.icon className="mt-0.5 size-4 shrink-0 text-primary" />
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm font-medium">{feature.title}</span>
                  <span className="text-xs text-muted-foreground">{feature.text}</span>
                </div>
              </div>
            ))}
          </div>

          <Separator />

          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="secondary">Tauri 2</Badge>
              <Badge variant="secondary">Rust</Badge>
              <Badge variant="secondary">React 19</Badge>
              <Badge variant="secondary">TypeScript</Badge>
              <Badge variant="secondary">Tailwind v4</Badge>
              <Badge variant="secondary">shadcn/ui</Badge>
              <Badge variant="secondary">SQLite</Badge>
              <Badge variant="secondary">SSE realtime</Badge>
            </div>
            <div className="flex items-center gap-2 rounded-lg border bg-muted/30 px-3 py-2">
              <GitBranchIcon className="size-4 shrink-0 text-muted-foreground" />
              <span className="min-w-0 flex-1 truncate font-mono text-xs">{REPO_URL}</span>
              <Button variant="outline" size="sm" onClick={() => void copyRepo()}>
                {copied ? (
                  <CheckIcon data-icon="inline-start" />
                ) : (
                  <CopyIcon data-icon="inline-start" />
                )}
                {copied ? "Disalin" : "Salin"}
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setExportOpen(true)}
            >
              <CopyIcon data-icon="inline-start" />
              Ekspor backup
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setImportOpen(true)}
            >
              Impor backup
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              onClick={() => setChangelogOpen(true)}
            >
              Changelog
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="flex-1"
              disabled={checkingUpdate}
              onClick={() => void runUpdateCheck()}
            >
              {checkingUpdate ? "Cek…" : "Cek pembaruan"}
            </Button>
          </div>

          <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
            <SparklesIcon className="size-3" />
            Dibuat untuk operator tunggal · opencode-hop desktop · 2026
          </p>
          <DialogDescription className="sr-only">Tentang aplikasi</DialogDescription>
        </DialogContent>
      </Dialog>

      <Dialog open={changelogOpen} onOpenChange={setChangelogOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Changelog</DialogTitle>
            <DialogDescription>Riwayat versi opencode-todo.</DialogDescription>
          </DialogHeader>
          <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto pr-1">
            {CHANGELOG.map((entry) => (
              <div key={entry.version} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">v{entry.version}</Badge>
                  <span className="text-xs text-muted-foreground">{entry.date}</span>
                </div>
                <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
                  {entry.changes.map((change, index) => (
                    <li key={index}>{change}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={exportOpen} onOpenChange={setExportOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ekspor backup</DialogTitle>
            <DialogDescription>
              JSON disalin ke clipboard. Berisi workshop, todo, setting, pin, sampah, dan opsional
              data chat hop.
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-start justify-between gap-4 rounded-lg border p-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium">Sertakan data chat hop</span>
              <span className="text-xs text-muted-foreground">
                Sesi, pesan, dan part percakapan. Matikan kalau tidak mau chat ikut tersalin.
              </span>
            </div>
            <Switch checked={includeChat} onCheckedChange={(next) => setIncludeChat(next)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setExportOpen(false)}>
              Batal
            </Button>
            <Button disabled={exporting} onClick={() => void exportBackup()}>
              {exporting ? "Menyalin…" : "Salin backup"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmImport}
        title="Pulihkan backup"
        message="Data aplikasi (workshop, todo, setting, pin, sampah) akan diganti dengan isi backup. Data chat hop dari backup ditambahkan ke DB hop (backup DB hop otomatis dibuat lebih dulu). Lanjutkan?"
        confirmLabel="Pulihkan"
        danger
        onConfirm={() => {
          setConfirmImport(false);
          void runImport();
        }}
        onCancel={() => setConfirmImport(false)}
      />

      <Dialog open={importOpen} onOpenChange={setImportOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Impor backup</DialogTitle>
            <DialogDescription>Tempel JSON hasil Ekspor backup, lalu Import.</DialogDescription>
          </DialogHeader>
          <Textarea
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder='{"version":1,"workshops":[...]}'
            className="min-h-40 font-mono text-xs"
          />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setImportOpen(false)}>
              Batal
            </Button>
            <Button
              disabled={importing || importText.trim() === ""}
              onClick={() => setConfirmImport(true)}
            >
              Import
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
