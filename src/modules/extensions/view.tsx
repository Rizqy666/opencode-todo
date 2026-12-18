import { useCallback, useEffect, useState } from "react";
import { PlugIcon, PuzzleIcon, RefreshCwIcon, SearchIcon, SparklesIcon } from "lucide-react";

import { PageHeader } from "@/components/PageHeader";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { toast } from "@/components/ui/toast";
import {
  getExtensionsStatus,
  installSkillSh,
  runServiceAction,
  searchSkillsSh,
  trendingSkillsSh,
  toggleMcp,
  toggleSkill,
  type ExtensionsStatus,
  type SkillsShResult,
} from "@/lib/invoke";

const RESTART_MESSAGE = "Skill berubah di disk. Restart service hop agar terbaca.";

export default function ExtensionsView() {
  const [status, setStatus] = useState<ExtensionsStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [restartOpen, setRestartOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SkillsShResult[] | null>(null);
  const [trending, setTrending] = useState<SkillsShResult[] | null>(null);
  const [page, setPage] = useState(0);
  const [searching, setSearching] = useState(false);
  const [installing, setInstalling] = useState<string | null>(null);

  const load = useCallback(async (quiet = false) => {
    if (quiet) setRefreshing(true);
    try {
      setStatus(await getExtensionsStatus());
      setError(null);
    } catch (err: unknown) {
      setError(String(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initial = window.setTimeout(() => void load(), 0);
    return () => window.clearTimeout(initial);
  }, [load]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      trendingSkillsSh()
        .then(setTrending)
        .catch(() => setTrending([]));
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const onToggleSkill = async (id: string, enabled: boolean) => {
    setBusy(id);
    try {
      await toggleSkill(id, enabled);
      await load(true);
      setRestartOpen(true);
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah skill", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const onToggleMcp = async (name: string, connect: boolean) => {
    setBusy(name);
    try {
      await toggleMcp(name, connect);
      await load(true);
      toast.add({
        title: connect ? "MCP connected" : "MCP disconnected",
        description: name,
        type: "success",
      });
    } catch (err: unknown) {
      toast.add({ title: "Gagal ubah MCP", description: String(err), type: "error" });
    } finally {
      setBusy(null);
    }
  };

  const PAGE_SIZE = 8;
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

  const install = async (item: SkillsShResult) => {
    setInstalling(item.id);
    try {
      const result = await installSkillSh(item.source, item.skillId);
      toast.add({
        title: "Skill terpasang",
        description: `${result.files} file → ${result.path}`,
        type: "success",
      });
      await load(true);
      setRestartOpen(true);
    } catch (err: unknown) {
      toast.add({ title: "Pemasangan gagal", description: String(err), type: "error" });
    } finally {
      setInstalling(null);
    }
  };

  const restart = async () => {
    setRestartOpen(false);
    const result = await runServiceAction("restart");
    if (result.ok)
      toast.add({ title: "Service restart", description: result.message, type: "success" });
    else toast.add({ title: "Mulai ulang gagal", description: result.message, type: "error" });
  };

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Gagal memuat ekstensi</AlertTitle>
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Ekstensi"
        description="Skill, MCP server, dan plugin yang tersedia untuk hop."
      >
        <Button variant="outline" size="sm" disabled={refreshing} onClick={() => void load(true)}>
          {refreshing ? (
            <Spinner data-icon="inline-start" />
          ) : (
            <RefreshCwIcon data-icon="inline-start" />
          )}
          Refresh
        </Button>
      </PageHeader>

      <Alert>
        <AlertTitle>On/off skill butuh restart</AlertTitle>
        <AlertDescription>
          Skill dipindah ke folder nonaktif milik app; service hop membaca ulang saat restart. MCP
          bisa connect/disconnect langsung.
        </AlertDescription>
      </Alert>

      {loading || !status ? (
        <Skeleton className="h-64" />
      ) : (
        <Tabs defaultValue="skills">
          <TabsList className="h-auto w-full flex-wrap justify-start">
            <TabsTrigger value="skills">Skill ({status.skills.length})</TabsTrigger>
            <TabsTrigger value="mcp">MCP ({status.mcp.length})</TabsTrigger>
            <TabsTrigger value="plugins">Plugin ({status.plugins.length})</TabsTrigger>
            <TabsTrigger value="catalog">skills.sh</TabsTrigger>
          </TabsList>

          <TabsContent value="skills">
            {status.skills.length === 0 ? (
              <Empty className="border border-dashed">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <SparklesIcon />
                  </EmptyMedia>
                  <EmptyTitle>Belum ada skill</EmptyTitle>
                  <EmptyDescription>Folder skills di config masih kosong.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-2">
                {status.skills.map((skill) => (
                  <Card key={skill.id} size="sm">
                    <CardContent className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-medium">{skill.name}</span>
                          <Badge variant={skill.enabled ? "default" : "secondary"}>
                            {skill.enabled ? "aktif" : "nonaktif"}
                          </Badge>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {skill.id}
                          </span>
                        </div>
                        {skill.description && (
                          <p className="line-clamp-2 text-xs text-muted-foreground">
                            {skill.description}
                          </p>
                        )}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy === skill.id}
                        onClick={() => void onToggleSkill(skill.id, !skill.enabled)}
                      >
                        {busy === skill.id && <Spinner data-icon="inline-start" />}
                        {skill.enabled ? "Nonaktifkan" : "Aktifkan"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="mcp">
            {status.mcp.length === 0 ? (
              <Empty className="border border-dashed">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <PlugIcon />
                  </EmptyMedia>
                  <EmptyTitle>Belum ada server MCP</EmptyTitle>
                  <EmptyDescription>Tambahkan MCP di config hop.</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ) : (
              <div className="flex flex-col gap-2">
                {status.mcp.map((server) => (
                  <Card key={server.name} size="sm">
                    <CardContent className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 flex-col gap-0.5">
                        <span className="flex items-center gap-2 text-sm font-medium">
                          {server.title ?? server.name}
                          <Badge variant={server.connected ? "default" : "secondary"}>
                            {server.status}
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
                        onClick={() => void onToggleMcp(server.name, !server.connected)}
                      >
                        {busy === server.name && <Spinner data-icon="inline-start" />}
                        {server.connected ? "Disconnect" : "Connect"}
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="catalog">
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
                <p className="text-sm text-muted-foreground">
                  Memuat skill trending dari skills.sh…
                </p>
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
                    const installed = status.skills.some((skill) => skill.id === item.skillId);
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
                            disabled={installed || installing === item.id}
                            onClick={() => void install(item)}
                          >
                            {installing === item.id && <Spinner data-icon="inline-start" />}
                            {installed ? "Terpasang" : "Pasang"}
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
            </div>
          </TabsContent>

          <TabsContent value="plugins">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PuzzleIcon className="size-4 text-muted-foreground" />
                  Plugin terpasang
                </CardTitle>
                <CardDescription>
                  {status.plugins.length} plugin aktif. Plugin builtin dikelola hop; on/off plugin
                  config lewat file config.
                </CardDescription>
              </CardHeader>
              <CardContent className="flex max-h-[60vh] flex-col gap-1 overflow-y-auto">
                {status.plugins.map((plugin) => (
                  <div
                    key={plugin.id}
                    className="flex items-center justify-between gap-2 border-b py-1.5 last:border-b-0"
                  >
                    <span className="min-w-0 truncate font-mono text-xs">{plugin.id}</span>
                    <span className="flex shrink-0 items-center gap-2 text-[11px] text-muted-foreground">
                      {plugin.source}
                      <Badge variant={plugin.status === "active" ? "default" : "secondary"}>
                        {plugin.status}
                      </Badge>
                    </span>
                  </div>
                ))}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      )}

      <ConfirmDialog
        open={restartOpen}
        title="Mulai ulang layanan hop"
        message={RESTART_MESSAGE}
        confirmLabel="Restart"
        danger
        onConfirm={() => void restart()}
        onCancel={() => setRestartOpen(false)}
      />
    </div>
  );
}
