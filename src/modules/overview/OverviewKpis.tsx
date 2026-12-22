import { ActivityIcon, CoinsIcon, ListTodoIcon, MessageSquareIcon, WalletIcon } from "lucide-react";

import { useI18n } from "@/lib/i18n";
import { formatUsd } from "@/lib/pricing";
import { formatTokens, KpiCard, SegmentBar } from "./OverviewParts";

type OverviewKpisProps = {
  totalTokens: number;
  sessionCount: number;
  tokensCache: number;
  tokensIn: number;
  tokensOut: number;
  totalCost: number;
  todoTotal: number;
  pending: number;
  running: number;
  done: number;
  failed: number;
  daily: { sessions: number }[];
};

export function OverviewKpis({
  totalTokens,
  sessionCount,
  tokensCache,
  tokensIn,
  tokensOut,
  totalCost,
  todoTotal,
  pending,
  running,
  done,
  failed,
  daily,
}: OverviewKpisProps) {
  const t = useI18n();
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <KpiCard
        icon={MessageSquareIcon}
        label={t("overview.tokens")}
        value={formatTokens(totalTokens)}
        detail={`${sessionCount} sesi · cache ${formatTokens(tokensCache)}`}
      >
        <SegmentBar
          segments={[
            { label: "Masuk", value: tokensIn, className: "bg-sky-500" },
            { label: "Keluar", value: tokensOut, className: "bg-primary" },
            { label: "Cache", value: tokensCache, className: "bg-emerald-500" },
          ]}
        />
      </KpiCard>
      <KpiCard
        icon={WalletIcon}
        label={t("overview.cost")}
        value={formatUsd(totalCost)}
        detail="Akumulasi seluruh sesi hop"
      >
        <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
          <CoinsIcon className="size-3.5" />
          rata-rata ${formatUsd(sessionCount ? totalCost / sessionCount : 0)} / sesi
        </div>
      </KpiCard>
      <KpiCard
        icon={ListTodoIcon}
        label={t("overview.tasks")}
        value={String(todoTotal)}
        detail={`${pending} antre · ${running} jalan · ${done} selesai`}
      >
        <SegmentBar
          segments={[
            { label: "Antre", value: pending, className: "bg-amber-500" },
            { label: "Jalan", value: running, className: "bg-primary" },
            { label: "Selesai", value: done, className: "bg-emerald-500" },
            { label: "Gagal", value: failed, className: "bg-destructive" },
          ]}
        />
      </KpiCard>
      <KpiCard
        icon={ActivityIcon}
        label={t("overview.activeToday")}
        value={String(daily[6]?.sessions ?? 0)}
        detail={`${daily.reduce((sum, d) => sum + d.sessions, 0)} sesi dalam 7 hari`}
      />
    </div>
  );
}