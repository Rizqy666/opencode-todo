import { useState } from "react";
import { ScrollTextIcon } from "lucide-react";

import { ReadableLogList } from "@/components/ReadableLogList";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "@/components/ui/toast";
import { farmLogTail } from "@/lib/invoke";

export function FarmLogPanel({ recentLog }: { recentLog: string[] }) {
  const [open, setOpen] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const openLog = async () => {
    setOpen(true);
    setLoading(true);
    try {
      setLines(await farmLogTail(120));
    } catch (err: unknown) {
      toast.add({ title: "Gagal memuat log", description: String(err), type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="flex flex-wrap items-center gap-2">
            <ScrollTextIcon className="size-4 text-muted-foreground" />
            Aktivitas farm terakhir
            <Badge variant="secondary">{recentLog.length} baris</Badge>
          </CardTitle>
          <CardDescription>
            Diterjemahkan ke bahasa sehari-hari; log worker dan runner digabung. Secret/email
            disamarkan.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-2">
          <ReadableLogList
            lines={recentLog}
            emptyText="Belum ada aktivitas farm."
            maxHeightClass="max-h-64"
            showRaw={false}
          />
          <div className="flex justify-end">
            <Button size="sm" variant="outline" onClick={() => void openLog()}>
              Lihat log lengkap
            </Button>
          </div>
        </CardContent>
      </Card>
      <Dialog open={open} onOpenChange={(next) => (next ? undefined : setOpen(false))}>
        <DialogContent className="sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Log farm TokenHarbor</DialogTitle>
            <DialogDescription>
              Worker terbaru + log runner, 120 baris terakhir (secret dimask).
            </DialogDescription>
          </DialogHeader>
          {loading ? (
            <p className="text-sm text-muted-foreground">Memuat…</p>
          ) : (
            <ReadableLogList lines={lines} emptyText="(kosong)" maxHeightClass="max-h-[65vh]" />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}