import { ActivityIcon, LandmarkIcon, ServerIcon } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import type { ServiceStatus } from "@/lib/invoke";
import { StatusTile } from "./OverviewParts";

type OverviewStatusProps = {
  status: ServiceStatus;
};

export function OverviewStatus({ status }: OverviewStatusProps) {
  const t = useI18n();
  const serviceOnline = Boolean(status.online);
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <LandmarkIcon className="size-4 text-muted-foreground" />
          {t("overview.status")}
        </CardTitle>
        <CardDescription>{t("overview.statusDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2">
        <StatusTile
          icon={ServerIcon}
          label="Layanan hop"
          value={serviceOnline ? "Aktif" : "Mati"}
          detail={serviceOnline ? status.url : (status.error ?? "service tidak merespons")}
          tone={serviceOnline ? "ok" : "bad"}
        />
        <StatusTile
          icon={ActivityIcon}
          label="Provider"
          value={`${status.providers.length} aktif`}
          detail={status.providers.map((p) => p.name).join(", ") || "belum ada provider"}
          tone={status.providers.length > 0 ? "ok" : "warn"}
        />
      </CardContent>
    </Card>
  );
}