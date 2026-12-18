import { useEffect, useState } from "react";
import { SearchIcon, ShieldAlertIcon, ShieldCheckIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { toast } from "@/components/ui/toast";
import {
  installSkillSh,
  searchSkillsSh,
  skillAudit,
  trendingSkillsSh,
  type SkillAudit,
  type SkillInfo,
  type SkillsShResult,
} from "@/lib/invoke";
import { isBadStatus, statusLabel } from "./labels";

const PAGE_SIZE = 8;

type CatalogTabProps = {
  skills: SkillInfo[];
  onChanged: () => Promise<void>;
  onRestart: () => void;
};

export function CatalogTab({ skills, onChanged, onRestart }: CatalogTabProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SkillsShResult[] | null>(null);
  const [trending, setTrending] = useState<SkillsShResult[] | null>(null);
  const [page, setPage] = useState(0);
  const [searching, setSearching] = useState(false);
  const [auditing, setAuditing] = useState<string | null>(null);
  const [installing, setInstalling] = useState<string | null>(null);
  const [pending, setPending] = useState<SkillsShResult | null>(null);
  const [audits, setAudits] = useState<SkillAudit[] | null>(null);
  const [auditError, setAuditError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(() => {
      trendingSkillsSh()
        .then((items) => {
          if (active) setTrending(items);
        })
        .catch(() => {
          if (active) setTrending([]);
        });
    }, 0);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, []);

  const catalog = results ?? trending ?? [];
  const pageCount = Math.max(1, Math.ceil(catalog.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const paged = catalog.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const searchCatalog = async () => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    setSearching(true);
    try {
      setPage(0);
      setResults(await searchSkillsSh(trimmed, 50));
    } catch (err: unknown) {
      toast.add({ title: "Pencarian gagal", description: String(err), type: "error" });
    } finally {
      setSearching(false);
    }
  };

  const openAudit = async (item: SkillsShResult) => {
    setPending(item);
    setAudits(null);
    setAuditError(null);
    setAuditing(item.id);
    try {
      setAudits(await skillAudit(item.source, item.skillId));
    } catch (err: unknown) {
      setAuditError(String(err));
    } finally {
      setAuditing(null);
    }
  };

  const confirmInstall = async () => {
    if (!pending) return;
    const item = pending;
    setInstalling(item.id);
    try {
      const result = await installSkillSh(item.source, item.skillId);
      toast.add({
        title: "Skill terpasang",
        description: `${result.files} file → ${result.path}`,
        type: "success",
      });
      setPending(null);
      await onChanged();
      onRestart();
    } catch (err: unknown) {
      toast.add({ title: "Pemasangan gagal", description: String(err), type: "error" });
    } finally {
      setInstalling(null);
    }
  };

  const failedAudits = audits?.filter((audit) => isBadStatus(audit.status)) ?? [];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-2">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              void searchCatalog();
            }
          }}
          placeholder="Cari skill di skills.sh… (mis. react, supabase)"
        />
        <Button
          variant="outline"
          disabled={searching || query.trim().length < 2}
          onClick={() => void searchCatalog()}
        >
          {searching ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <SearchIcon data-icon="inline-start" />
          )}
          Cari
        </Button>
      </div>
      {results === null && trending === null && (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((row) => (
            <Skeleton key={row} className="h-14" />
          ))}
        </div>
      )}
      {results === null && trending !== null && trending.length > 0 && (
        <span className="text-[11px] font-medium tracking-wide text-muted-foreground uppercase">
          Sedang trending di skills.sh
        </span>
      )}
      {catalog.length === 0 && results !== null && (
        <p className="text-sm text-muted-foreground">Tidak ada hasil.</p>
      )}
      {catalog.length > 0 && (
        <div className="flex flex-col gap-2">
          {paged.map((item) => {
            const installed = skills.some((skill) => skill.id === item.skillId);
            const checking = auditing === item.id;
            return (
              <Card key={item.id} size="sm">
                <CardContent className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-sm font-medium">{item.name}</span>
                    <span className="truncate font-mono text-[11px] text-muted-foreground">
                      {item.source}
                      {item.installs > 0
                        ? ` · ${item.installs.toLocaleString("en-US")} instalasi`
                        : ""}
                    </span>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={installed || checking || installing === item.id}
                    onClick={() => void openAudit(item)}
                  >
                    {(checking || installing === item.id) && <Spinner data-icon="inline-start" />}
                    {installed ? "Terpasang" : checking ? "Cek audit…" : "Pasang"}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
      {catalog.length > PAGE_SIZE && (
        <div className="flex items-center justify-between gap-2 pt-1 text-xs text-muted-foreground">
          <Button
            variant="outline"
            size="sm"
            disabled={safePage === 0}
            onClick={() => setPage(Math.max(0, safePage - 1))}
          >
            Sebelumnya
          </Button>
          <span>
            Hal {safePage + 1} / {pageCount} · {catalog.length} skill
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage(Math.min(pageCount - 1, safePage + 1))}
          >
            Berikutnya
          </Button>
        </div>
      )}

      <Dialog
        open={pending !== null}
        onOpenChange={(open) => {
          if (!open && installing === null) setPending(null);
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Audit skill sebelum pasang</DialogTitle>
            <DialogDescription>
              {pending ? `${pending.source}/${pending.skillId}` : ""}
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-3">
            {auditing !== null && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Spinner className="size-4" />
                Mengambil hasil audit dari skills.sh…
              </p>
            )}
            {auditing === null && auditError && (
              <p className="text-sm text-muted-foreground">
                Audit tidak tersedia ({auditError}). Lanjutkan hanya jika sumber skill dipercaya.
              </p>
            )}
            {auditing === null && !auditError && audits && audits.length === 0 && (
              <p className="text-sm text-muted-foreground">
                Belum ada hasil audit untuk skill ini di skills.sh.
              </p>
            )}
            {audits && audits.length > 0 && (
              <div className="flex flex-col gap-1.5">
                {audits.map((audit) => (
                  <div
                    key={audit.provider}
                    className="flex items-center justify-between gap-2 border-b py-1 last:border-b-0"
                  >
                    <span className="text-sm">{audit.provider}</span>
                    <Badge variant={isBadStatus(audit.status) ? "destructive" : "secondary"}>
                      {isBadStatus(audit.status) ? (
                        <ShieldAlertIcon className="size-3" />
                      ) : (
                        <ShieldCheckIcon className="size-3" />
                      )}
                      {statusLabel(audit.status)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
            {failedAudits.length > 0 && (
              <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                {failedAudits.length} audit gagal ({failedAudits.map((a) => a.provider).join(", ")}
                ). Skill tetap bisa dipasang, tapi periksa isinya dulu.
              </p>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              disabled={installing !== null}
              onClick={() => setPending(null)}
            >
              Batal
            </Button>
            <Button
              variant={failedAudits.length > 0 ? "destructive" : "default"}
              disabled={auditing !== null || installing !== null}
              onClick={() => void confirmInstall()}
            >
              {installing !== null && <Spinner data-icon="inline-start" />}
              {failedAudits.length > 0 ? "Tetap pasang" : "Pasang"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
