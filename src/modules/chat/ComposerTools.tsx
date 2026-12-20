import { useState } from "react";
import { CameraIcon, MicIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { captureScreen, captureVoice, ocrImage } from "@/lib/invoke";

type ComposerToolsProps = {
  disabled: boolean;
  onImage: (name: string, uri: string) => void;
  onText: (text: string) => void;
};

export function ComposerTools({ disabled, onImage, onText }: ComposerToolsProps) {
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
      toast.add({
        title: "Input suara gagal",
        description: String(err),
        type: "error",
      });
    } finally {
      setBusy(null);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="rounded-full"
        onClick={() => void shot()}
        disabled={disabled || busy !== null}
        aria-label="Tangkap layar"
        title="Tangkap layar dan lampirkan"
      >
        {busy === "screen" ? <Spinner /> : <CameraIcon />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="rounded-full"
        onClick={() => void voice()}
        disabled={disabled || busy !== null}
        aria-label="Input suara"
        title="Input suara (Windows Speech Recognition)"
      >
        {busy === "voice" ? <Spinner /> : <MicIcon />}
      </Button>
    </>
  );
}
