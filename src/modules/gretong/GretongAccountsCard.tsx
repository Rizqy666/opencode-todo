import { KeyRoundIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { GretongAccounts } from "@/lib/invoke";

type GretongAccountsCardProps = {
  data: GretongAccounts | null;
};

function formatBytes(value: number): string {
  if (value <= 0) return "-";
  if (value >= 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${value} B`;
}

function formatStamp(value: number | null): string {
  if (!value) return "-";
  return new Date(value).toLocaleString("id-ID");
}

export function GretongAccountsCard({ data }: GretongAccountsCardProps) {
  if (!data) return null;
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2">
          <KeyRoundIcon className="size-4 text-muted-foreground" />
          Ringkasan akun Gretong
          <Badge variant="outline" className="font-mono text-[10px]">
            {data.total} slot/akun · {data.active} aktif
          </Badge>
        </CardTitle>
        <CardDescription>
          Slot/akun hasil farm (key tersimpan terenkripsi di <code>pool.enc</code>,{" "}
          {formatBytes(data.poolBytes)} · update {formatStamp(data.poolUpdatedAt)}). Aktif =
          dipakai model di catalog.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-md border border-border/60 p-2">
            <div className="font-mono text-lg leading-none">{data.total}</div>
            <div className="text-[10px] text-muted-foreground">total slot/key</div>
          </div>
          <div className="rounded-md border border-border/60 p-2">
            <div className="font-mono text-lg leading-none text-emerald-500">{data.active}</div>
            <div className="text-[10px] text-muted-foreground">aktif</div>
          </div>
          <div className="rounded-md border border-border/60 p-2">
            <div className="font-mono text-lg leading-none text-muted-foreground">
              {data.total - data.active}
            </div>
            <div className="text-[10px] text-muted-foreground">nonaktif</div>
          </div>
        </div>
        {data.accounts.length === 0 ? (
          <p className="text-xs text-muted-foreground">Belum ada slot/akun.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] text-muted-foreground">
                <tr className="border-b">
                  <th className="py-1.5 pr-2 font-medium">Slot</th>
                  <th className="py-1.5 pr-2 font-medium">Status</th>
                  <th className="py-1.5 font-medium">Model</th>
                </tr>
              </thead>
              <tbody>
                {data.accounts.map((account) => (
                  <tr key={account.slot} className="border-b border-border/50 last:border-0">
                    <td className="py-1.5 pr-2 font-mono" title="slot hash (dimask)">
                      {account.masked}
                    </td>
                    <td className="py-1.5 pr-2">
                      <Badge variant={account.active ? "default" : "secondary"}>
                        {account.active ? "aktif" : "nonaktif"}
                      </Badge>
                    </td>
                    <td className="py-1.5">
                      <span className="font-mono text-[11px]">
                        {account.models.length > 0
                          ? account.models.map((model) => `@grt/${model}`).join(", ")
                          : "belum dipakai"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
