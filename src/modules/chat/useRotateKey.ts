import { useState } from "react";

import { toast } from "@/components/ui/toast";
import { poolForceRotate } from "@/lib/invoke";

export function useRotateKey() {
  const [open, setOpen] = useState(false);
  const [rotating, setRotating] = useState(false);

  const request = () => setOpen(true);
  const cancel = () => setOpen(false);
  const confirm = async () => {
    setOpen(false);
    setRotating(true);
    try {
      const message = await poolForceRotate();
      toast.add({ title: "Rotasi key selesai", description: message, type: "success" });
    } catch (err: unknown) {
      toast.add({ title: "Rotasi key gagal", description: String(err), type: "error" });
    } finally {
      setRotating(false);
    }
  };

  return { open, rotating, request, cancel, confirm };
}
