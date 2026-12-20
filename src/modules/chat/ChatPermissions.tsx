import { ShieldAlertIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { PermissionRequest } from "@/lib/invoke";

type ChatPermissionsProps = {
  requests: PermissionRequest[];
  onReply: (request: PermissionRequest, decision: "once" | "always" | "reject") => void;
};

export function ChatPermissions({ requests, onReply }: ChatPermissionsProps) {
  if (requests.length === 0) return null;
  return (
    <div className="mx-3 mb-2 flex flex-col gap-2">
      {requests.map((request) => (
        <div
          key={request.id}
          className="flex flex-col gap-2 rounded-lg border border-amber-500/40 bg-amber-500/10 px-3 py-2.5"
        >
          <div className="flex items-start gap-2">
            <ShieldAlertIcon className="mt-0.5 size-4 shrink-0 text-amber-500" />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-sm font-medium">Izin diperlukan: {request.action}</span>
              {request.message && (
                <span className="text-xs text-muted-foreground">{request.message}</span>
              )}
              {request.resources.length > 0 && (
                <span className="font-mono text-[11px] break-all text-muted-foreground">
                  {request.resources.join(", ")}
                </span>
              )}
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => onReply(request, "once")}>
              Izinkan sekali
            </Button>
            <Button size="sm" variant="outline" onClick={() => onReply(request, "always")}>
              Selalu izinkan
            </Button>
            <Button size="sm" variant="destructive" onClick={() => onReply(request, "reject")}>
              Tolak
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
