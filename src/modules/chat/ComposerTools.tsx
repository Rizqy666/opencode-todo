import { useState } from "react";
import { CameraIcon, MicIcon, PaperclipIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { captureScreen, captureVoice, ocrImage } from "@/lib/invoke";

type ComposerToolsProps = {
  disabled: boolean;
  onPickFile: () => void;
  onImage: (name: string, uri: string) => void;
  onText: (text: string) => void;
};

export function ComposerTools({ disabled, onPickFile, onImage, onText }: ComposerToolsProps) {
  const [busy, setBusy] = useState<"screen" | "voice" | null>(null);

  const shot = async () => {
    if (busy) return;
    setBusy("screen");
    try {
      const uri = await captureScreen();
      onImage(`screenshot-${Date.now()}.png`, uri);
      const recognized = await ocrImage(uri).catch(() => "");
      if (recognized.trim()) onText(recognized.trim());
    } catch (err: unknown) {
      toast.add({ title: "Tangkapan layar gagal", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const voice = async () => {
    if (busy) return;
    setBusy("voice");
    try {
      const text = await captureVoice();
      if (text.trim()) {
        onText(text.trim());
        toast.add({ title: "Suara dikenali", description: text.trim(), type: "success" });
      }
    } catch (err: unknown) {
      toast.add({ title: "Input suara gagal", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="rounded-full"
            disabled={disabled || busy !== null}
            aria-label="Lampirkan atau tangkap"
            title="Lampirkan berkas, tangkap layar, atau input suara"
          />
        }
      >
        {busy ? <Spinner /> : <PaperclipIcon />}
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" side="top" sideOffset={6} className="w-52">
        <DropdownMenuGroup>
          <DropdownMenuItem disabled={disabled || busy !== null} onClick={onPickFile}>
            <PaperclipIcon />
            Lampirkan berkas
          </DropdownMenuItem>
          <DropdownMenuItem disabled={disabled || busy !== null} onClick={() => void shot()}>
            <CameraIcon />
            Tangkap layar + OCR
          </DropdownMenuItem>
          <DropdownMenuItem disabled={disabled || busy !== null} onClick={() => void voice()}>
            <MicIcon />
            Input suara
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
