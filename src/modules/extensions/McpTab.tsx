import { useState } from "react";
import { PlugIcon, PlusIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import { toggleMcp, type McpInfo } from "@/lib/invoke";
import { AddMcpDialog } from "./AddMcpDialog";
import { ListToolbar } from "./ListToolbar";
import { statusLabel } from "./labels";
import { useListPager } from "./useListPager";

type McpTabProps = {
  servers: McpInfo[];
  onChanged: () => Promise<void>;
  onRestart: () => void;
};

const searchText = (server: McpInfo) =>
  `${server.name} ${server.title ?? ""} ${server.status} ${server.connected ? "terhubung" : "terputus"}`;

export function McpTab({ servers, onChanged, onRestart }: McpTabProps) {
  const [busy, setBusy] = useState<string | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const pager = useListPager(servers, searchText);

  const onToggle = async (name: string, connect: boolean) => {
    setBusy(name);
    try {
      await toggleMcp(name, connect);
      await onChanged();
      toast.add({
        title: connect ? "MCP terhubung" : "MCP terputus",
        description: name,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah MCP", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex justify-end">
        <Button variant="outline" size="sm" onClick={() => setAddOpen(true)}>
          <PlusIcon data-icon="inline-start" />
          Tambah MCP
        </Button>
      </div>

      {servers.length === 0 ? (
        <Empty className="border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PlugIcon />
            </EmptyMedia>
            <EmptyTitle>Belum ada server MCP</EmptyTitle>
            <EmptyDescription>Tambahkan server MCP lewat tombol Tambah MCP.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <ListToolbar
            query={pager.query}
            onQueryChange={pager.setQuery}
            placeholder="Cari server MCP (nama, judul, status)…"
            page={pager.page}
            pageCount={pager.pageCount}
            filteredCount={pager.filteredCount}
            total={pager.total}
            onPageChange={pager.setPage}
          />
          {pager.filteredCount === 0 ? (
            <p className="rounded-lg border border-dashed p-4 text-center text-sm text-muted-foreground">
              Tidak ada server MCP yang cocok.
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {pager.paged.map((server) => (
                <Card key={server.name} size="sm">
                  <CardContent className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="flex items-center gap-2 text-sm font-medium">
                        {server.title ?? server.name}
                        <Badge variant={server.connected ? "default" : "secondary"}>
                          {statusLabel(server.status)}
                        </Badge>
                      </span>
                      <span className="font-mono text-[11px] text-muted-foreground">
                        {server.name}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy === server.name}
                      onClick={() => void onToggle(server.name, !server.connected)}
                    >
                      {busy === server.name && <Spinner data-icon="inline-start" />}
                      {server.connected ? "Putuskan" : "Hubungkan"}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      <AddMcpDialog
        open={addOpen}
        onOpenChange={setAddOpen}
        onAdded={onChanged}
        onRestart={onRestart}
      />
    </div>
  );
}