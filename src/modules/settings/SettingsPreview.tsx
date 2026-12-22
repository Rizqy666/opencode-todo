import { useEffect, useState } from "react";
import { BotIcon, BrainIcon, CheckCircle2Icon, TerminalIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAppSettings } from "@/lib/settings";

const STEPS = [
  { tool: "berpikir", text: "Memeriksa struktur form login dan skema validasinya…" },
  { tool: "execute", text: "Menjalankan npm run build untuk memastikan tidak ada error…" },
  { tool: "membaca", text: "Membaca src/Login.tsx baris 1-120…" },
  { tool: "menulis", text: "Menerapkan validasi email + password pada form…" },
];

export function SettingsPreview() {
  const settings = useAppSettings();
  const [step, setStep] = useState(0);
  const [seconds, setSeconds] = useState(12);
  const current = STEPS[step % STEPS.length];

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStep((prev) => (prev + 1) % STEPS.length);
      setSeconds((prev) => prev + 1);
    }, 1400);
    return () => window.clearInterval(timer);
  }, []);

  const reasoningOpen = settings.reasoningBlocks === "expanded";
  const showPreview = settings.reasoningBlocks === "preview";
  const terminalOpen = settings.terminalBlocks === "expanded";
  const codeEditOpen = settings.codeEditBlocks === "expanded";
  const streaming =
    settings.reasoningBlocks === "expanded" ? current.text : `${current.text.slice(0, 34)}…`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          Pratinjau langsung
          <Badge variant="outline" className="gap-1.5 px-1.5 text-[10px]">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            berjalan
          </Badge>
        </CardTitle>
        <CardDescription>
          Simulasi percakapan saat hop sedang bekerja — berubah mengikuti pengaturan di kiri.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="flex flex-col items-end gap-1">
          <span className="text-[11px] text-muted-foreground">{settings.username || "Kamu"}</span>
          <div className="max-w-[85%] rounded-xl bg-secondary px-3 py-2 text-sm">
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
              {settings.reasoningBlocks === "headline" ? (
                <span className="animate-pulse">Berpikir…</span>
              ) : (
                "Berpikir"
              )}
              <span className="text-[10px]">{seconds}s</span>
            </span>
            {reasoningOpen && (
              <p className="text-[12px] text-muted-foreground">
                {streaming}
                <span className="animate-pulse">▍</span>
              </p>
            )}
            {!reasoningOpen && showPreview && (
              <p className="truncate text-[12px] text-muted-foreground">
                {streaming}
                <span className="animate-pulse">▍</span>
              </p>
            )}
          </div>

          <div className="flex flex-col gap-1 rounded-md border border-border/60 p-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <TerminalIcon className="size-3.5" />
              execute · {current.tool}
              <span className="relative ml-1 flex size-1.5">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary opacity-70" />
                <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
              </span>
            </span>
            {terminalOpen && (
              <pre className="rounded bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap">
                {"npm run build\n⏳ membangun proyek"}
                <span className="animate-pulse">▍</span>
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
              {settings.defaultModel.trim() || "Model belum dipilih"} · {seconds}s
              {settings.showTokenThroughput ? ` · ${(120 + step * 5).toFixed(1)} tok/s` : ""}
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
