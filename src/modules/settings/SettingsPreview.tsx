import { BotIcon, BrainIcon, CheckCircle2Icon, TerminalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppSettings } from "@/lib/settings";

export function SettingsPreview() {
  const settings = useAppSettings();
  const reasoningOpen = settings.reasoningBlocks === "expanded";
  const showPreview = settings.reasoningBlocks === "preview";
  const terminalOpen = settings.terminalBlocks === "expanded";
  const codeEditOpen = settings.codeEditBlocks === "expanded";

  return (
    <Card>
      <CardHeader>
        <CardTitle>Pratinjau tampilan</CardTitle>
        <CardDescription>
          Perubahan setting langsung terlihat pada contoh percakapan ini.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col items-end gap-1">
          <span className="text-[11px] text-muted-foreground">{settings.username || "Kamu"}</span>
          <div className="max-w-[80%] rounded-xl bg-secondary px-3 py-2 text-sm">
            Tolong rapikan halaman login dan tambahkan validasi.
          </div>
        </div>

        <div className="flex flex-col gap-2 rounded-xl border border-border/80 bg-muted/20 p-3">
          <span className="flex items-center gap-1.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
            <BotIcon className="size-3" />
            Agen
          </span>

          <div className="flex flex-col gap-1 rounded-md border border-border/60 p-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <BrainIcon className="size-3.5" />
              {settings.reasoningBlocks === "headline" ? "Berpikir…" : "Berpikir"}
              <span className="text-[10px]">2.1s</span>
            </span>
            {reasoningOpen && (
              <p className="text-[12px] text-muted-foreground">
                Saya akan memeriksa komponen form, lalu menambahkan validasi email dan password
                sebelum mengirim request.
              </p>
            )}
            {!reasoningOpen && showPreview && (
              <p className="truncate text-[12px] text-muted-foreground">
                Saya akan memeriksa komponen form, lalu menambahkan…
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1 rounded-md border border-border/60 p-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TerminalIcon className="size-3.5" />
              execute
              <span className="text-[10px]">12ms</span>
            </span>
            {terminalOpen && (
              <pre className="rounded bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap">
                npm run build{"\n"}✓ built in 4.2s
              </pre>
            )}
          </div>

          <div className="flex flex-col gap-1 rounded-md border border-border/60 p-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              Diubah src/Login.tsx
              <Badge
                variant="outline"
                className="border-destructive/40 font-mono text-[9px] text-destructive"
              >
                -2
              </Badge>
              <Badge
                variant="outline"
                className="border-primary/40 font-mono text-[9px] text-primary"
              >
                +3
              </Badge>
            </span>
            {codeEditOpen && (
              <div className="grid grid-cols-2 gap-1 font-mono text-[10px]">
                <pre className="rounded bg-destructive/10 p-2 text-destructive whitespace-pre-wrap">
                  {'<input type="text" />\n<button>Masuk</button>'}
                </pre>
                <pre className="rounded bg-primary/10 p-2 text-primary whitespace-pre-wrap">
                  {
                    '<input type="email" required />\n<button>Masuk</button>\n<span>Wajib diisi</span>'
                  }
                </pre>
              </div>
            )}
          </div>

          {settings.showAutoApprovalReason && (
            <Badge variant="outline" className="w-fit gap-1 text-[10px]">
              <CheckCircle2Icon className="size-3" />
              Disetujui otomatis: aturan izin
            </Badge>
          )}

          <div className="flex flex-wrap items-center gap-2 border-t border-border/60 pt-1.5 text-[11px] text-muted-foreground">
            <span>
              TJK · TH-DeepSeek V4.1 Flash (Free) · 12s
              {settings.showTokenThroughput ? " · 120 tok/s" : ""}
            </span>
          </div>
        </div>

        {settings.showShortcutHints && (
          <p className="text-[11px] text-muted-foreground">
            Enter kirim · Shift+Enter baris baru · Ctrl+K palette · Ctrl+/ shortcut
          </p>
        )}
      </CardContent>
    </Card>
  );
}
