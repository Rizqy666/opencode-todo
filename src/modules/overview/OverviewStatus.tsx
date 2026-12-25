import { ActivityIcon, DatabaseIcon, LandmarkIcon, ServerIcon, SproutIcon } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useI18n } from "@/lib/i18n";
import type { FarmStatus, ServiceStatus } from "@/lib/invoke";
import { StatusTile } from "./OverviewParts";

type OverviewStatusProps = {
  status: ServiceStatus;
  farm: FarmStatus;
};

export function OverviewStatus({ status, farm }: OverviewStatusProps) {
  const t = useI18n();
  const serviceOnline = Boolean(status.online);
  const farmStalled =
    !farm.runner?.running || (farm.lastActivityAgeSeconds ?? farm.lastIngestAgeSeconds ?? 0) > 600;
  const totalAccounts = farm.poolTotal;
  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-sm">
          <LandmarkIcon className="size-4 text-muted-foreground" />
          {t("overview.status")}
        </CardTitle>
        <CardDescription>{t("overview.statusDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatusTile
          icon={ServerIcon}
          label="Layanan hop"
          value={serviceOnline ? "Aktif" : "Mati"}
          detail={serviceOnline ? status.url : (status.error ?? "service tidak merespons")}
          tone={serviceOnline ? "ok" : "bad"}
        />
        <StatusTile
          icon={SproutIcon}
          label="Farm TokenHarbor"
          value={farm.runner?.running ? (farmStalled ? "Stagnan" : "Berjalan") : "Berhenti"}
          detail={
            farm.runner
              ? `+${farm.runner.added} akun · guard ${farm.guardBad}`
              : "farm-runner.json belum ada"
          }
          tone={farmStalled ? "warn" : "ok"}
        />
        <StatusTile
          icon={DatabaseIcon}
          label="Pool akun"
          value={`${totalAccounts} akun`}
          detail={`${farm.poolThk} key TH`}
          tone={totalAccounts > 0 ? "ok" : "muted"}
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