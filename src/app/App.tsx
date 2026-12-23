import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  InfoIcon,
  KeyboardIcon,
  MessageSquareIcon,
  MoonIcon,
  RefreshCwIcon,
  SunIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { listen } from "@tauri-apps/api/event";
import { relaunch } from "@tauri-apps/plugin-process";

import { AboutDialog } from "@/components/AboutDialog";
import { BackgroundIndicator } from "@/components/BackgroundIndicator";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ShortcutDialog } from "@/components/ShortcutDialog";
import { CommandPalette, type PaletteAction } from "@/components/CommandPalette";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { toast, Toaster } from "@/components/ui/toast";
import appIcon from "@/assets/app-icon.svg";
import {
  backupDaily,
  chatListSessions,
  farmRestartRunner,
  getAppInfo,
  hopEnsure,
  getFarmStatus,
  getServiceStatus,
  isTauri,
  runServiceAction,
  settingsGet,
  settingsSet,
} from "@/lib/invoke";
import { hideBootSplash, setBootText } from "@/lib/boot";
import { isHopAvailable, visibleModulesFor } from "@/lib/hopMode";
import { claimFarmAutoRestart, isFarmStalled } from "@/lib/farm";
import { applyDomTranslation, useI18n } from "@/lib/i18n";
import { hydrateSettings, useAppSettings } from "@/lib/settings";
import { modules } from "@/modules/registry";
import { useTodoAutoRunner } from "./useTodoAutoRunner";

export default function App() {
  const [activeId, setActiveId] = useState(modules[0].id);
  const [hopAvailable, setHopAvailable] = useState<boolean | null>(null);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const settings = useAppSettings();
  const t = useI18n();
  const bootRan = useRef(false);
  const [chatMounted, setChatMounted] = useState(false);
  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = localStorage.getItem("opencode-todo.theme");
    return saved === "light" ? "light" : "dark";
  });
  const firstThemeRun = useRef(true);

  const visibleModules = useMemo(() => visibleModulesFor(modules, hopAvailable !== false), [hopAvailable]);
  useTodoAutoRunner(hopAvailable === true);

  useEffect(() => {
    document.documentElement.style.fontSize = `${settings.fontSize}px`;
  }, [settings.fontSize]);

  useEffect(() => {
    return applyDomTranslation(settings.language === "en" ? "en" : "id");
  }, [settings.language]);

  useEffect(() => {
    if (!isTauri()) return undefined;
    const timer = window.setTimeout(() => {
      settingsSet("ui_settings", JSON.stringify(settings)).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [settings]);

  useEffect(() => {
    if (!isTauri()) return undefined;
    const timer = window.setTimeout(() => {
      settingsSet("todo.timeoutMinutes", String(settings.todoTimeoutMinutes)).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [settings.todoTimeoutMinutes]);

  useEffect(() => {
    if (!isTauri()) return undefined;
    const timer = window.setTimeout(() => {
      settingsSet("budget.dailyUsd", String(settings.dailyBudgetUsd)).catch(() => {});
    }, 500);
    return () => window.clearTimeout(timer);
  }, [settings.dailyBudgetUsd]);

  useEffect(() => {
    if (!isTauri() || !settings.autoRestartFarm) return undefined;
    let cancelled = false;
    const check = async () => {
      try {
        const farm = await getFarmStatus();
        if (!isFarmStalled(farm)) return;
        if (!claimFarmAutoRestart()) return;
        const result = await farmRestartRunner();
        if (cancelled) return;
        toast.add({
          title: result.ok ? "Farm direstart otomatis" : "Auto-restart farm gagal",
          description: result.message,
          type: result.ok ? "success" : "error",
        });
      } catch {
        // abaikan error sementara
      }
    };
    const initial = window.setTimeout(() => void check(), 15000);
    const timer = window.setInterval(() => void check(), 60_000);
    return () => {
      cancelled = true;
      window.clearTimeout(initial);
      window.clearInterval(timer);
    };
  }, [settings.autoRestartFarm]);

  useEffect(() => {
    if (!isTauri()) return undefined;
    const openQuickTodo = () => {
      setActiveId("todo");
      window.setTimeout(() => window.dispatchEvent(new Event("opencode-todo.quick-todo")), 60);
    };
    const openChat = () => setActiveId("chat");
    const unlisten = [
      listen("tray:quick-todo", openQuickTodo),
      listen("shortcut:quick-todo", openQuickTodo),
      listen("tray:open-chat", openChat),
      listen("shortcut:chat", openChat),
      listen<string>("tray:open-session", (event) => {
        setActiveId("chat");
        localStorage.setItem("opencode-todo.chat.pendingSession", event.payload);
        window.setTimeout(() => window.dispatchEvent(new Event("opencode-todo.open-session")), 80);
      }),
    ];
    return () => {
      for (const item of unlisten) void item.then((fn) => fn());
    };
  }, []);

  useEffect(() => {
    const onNavigate = (event: Event) => {
      const detail = (event as CustomEvent<string>).detail;
      if (typeof detail === "string" && modules.some((m) => m.id === detail)) {
        setActiveId(detail);
      }
    };
    window.addEventListener("opencode-todo.navigate", onNavigate);
    return () => window.removeEventListener("opencode-todo.navigate", onNavigate);
  }, []);

  useEffect(() => {
    if (!settings.dailyBackup || !isTauri()) return undefined;
    const today = new Date().toISOString().slice(0, 10);
    if (localStorage.getItem("opencode-todo.backup.lastDate") === today) return undefined;
    const timer = window.setTimeout(() => {
      backupDaily()
        .then(() => {
          localStorage.removeItem("opencode-todo.backup.daily");
          localStorage.setItem("opencode-todo.backup.lastDate", today);
        })
        .catch(() => {});
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [settings.dailyBackup]);

  useEffect(() => {
    if (bootRan.current) return;
    bootRan.current = true;
    const sleep = (ms: number) => new Promise((resolve) => window.setTimeout(resolve, ms));
    const bootstrap = async () => {
      try {
        if (!isTauri()) return;
        setBootText("memuat pengaturan…");
        const savedSettings = await settingsGet("ui_settings").catch(() => null);
        if (savedSettings) hydrateSettings(savedSettings);
        setBootText("memeriksa opencode-hop…");
        await hopEnsure().catch(() => null);
        const appInfo = await getAppInfo().catch(() => null);
        const ready = isHopAvailable(appInfo);
        setHopAvailable(ready);
        if (!ready) {
          setActiveId("todo");
          setBootText("mode Todo (tanpa opencode-hop)");
          return;
        }
        setBootText("memeriksa layanan hop…");
        let status = await getServiceStatus();
        if (!status.online) {
          setBootText("menyalakan layanan hop…");
          await runServiceAction("start");
          for (let attempt = 0; attempt < 25; attempt += 1) {
            await sleep(1000);
            status = await getServiceStatus();
            if (status.online) break;
          }
        }
        setBootText("memeriksa farm…");
        const farm = await getFarmStatus();
        if (isFarmStalled(farm) && claimFarmAutoRestart()) {
          setBootText("menyalakan farm runner…");
          await farmRestartRunner();
          await sleep(1500);
        }
        setBootText("siap");
      } catch {
        // splash tetap ditutup di finally
      } finally {
        await sleep(150);
        hideBootSplash();
      }
    };
    void bootstrap();
  }, []);

  useEffect(() => {
    const element = document.documentElement;
    element.classList.toggle("dark", theme === "dark");
    localStorage.setItem("opencode-todo.theme", theme);
    if (firstThemeRun.current) {
      firstThemeRun.current = false;
      return;
    }
    element.classList.add("theme-transition");
    const timer = window.setTimeout(() => element.classList.remove("theme-transition"), 320);
    return () => window.clearTimeout(timer);
  }, [theme]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const mod = event.ctrlKey || event.metaKey;
      if (mod && event.key === "/") {
        event.preventDefault();
        setShortcutsOpen((prev) => !prev);
        return;
      }
      if (mod && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setCmdOpen((prev) => !prev);
        return;
      }
      if (mod && /^[1-9]$/.test(event.key)) {
        const index = Number(event.key) - 1;
        if (visibleModules[index]) {
          event.preventDefault();
          setActiveId(visibleModules[index].id);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [visibleModules]);

  const restartApp = () => {
    if (isTauri()) void relaunch();
    else window.location.reload();
  };

  const actions: PaletteAction[] = [
    ...visibleModules.map((mod) => ({
      id: `go-${mod.id}`,
      label: `Buka ${mod.label}`,
      hint: "Modul",
      icon: mod.icon,
      run: () => setActiveId(mod.id),
    })),
    {
      id: "theme",
      label: theme === "dark" ? "Ganti ke tema terang" : "Ganti ke tema gelap",
      hint: "Tampilan",
      icon: theme === "dark" ? SunIcon : MoonIcon,
      run: () => setTheme((prev) => (prev === "dark" ? "light" : "dark")),
    },
    {
      id: "shortcuts",
      label: "Shortcut keyboard",
      hint: "Ctrl+/",
      icon: KeyboardIcon,
      run: () => setShortcutsOpen(true),
    },
    {
      id: "restart-app",
      label: "Restart aplikasi",
      hint: "Tutup lalu buka ulang",
      icon: RefreshCwIcon,
      run: () => restartApp(),
    },
    {
      id: "about",
      label: "Tentang opencode-todo",
      hint: "Info aplikasi",
      icon: InfoIcon,
      run: () => setAboutOpen(true),
    },
  ];
  const active = visibleModules.find((m) => m.id === activeId) ?? visibleModules[0];
  const ActiveView = active.view;
  const ActiveIcon = active.icon;
  const ChatView = modules.find((m) => m.id === "chat")?.view;
  if (active.id === "chat" && !chatMounted) setChatMounted(true);
  const viewFallback = (
    <div className="flex flex-col gap-3">
      <div className="h-8 w-48 animate-pulse rounded-md bg-muted" />
      <div className="h-32 w-full animate-pulse rounded-xl bg-muted" />
    </div>
  );

  return (
    <Toaster>
      <SidebarProvider className="h-full min-h-0">
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <div className="flex items-center gap-2 px-1 py-1 group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0">
              <img
                src={appIcon}
                alt="opencode-todo"
                className="size-8 max-w-none shrink-0 rounded-lg ring-1 ring-foreground/10"
              />
              <div className="flex min-w-0 flex-col group-data-[collapsible=icon]:hidden">
                <span className="truncate text-sm leading-tight font-semibold">opencode-todo</span>
                <span className="truncate text-xs leading-tight text-muted-foreground">
                  hop desktop
                </span>
              </div>
            </div>
          </SidebarHeader>
          <SidebarContent>
            {["Utama", "Pemantauan", "Sistem"].map((group) => {
              const items = visibleModules.filter((m) => m.group === group);
              if (items.length === 0) return null;
              return (
                <SidebarGroup key={group}>
                  <SidebarGroupLabel>{group}</SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu>
                      {items.map((m) => (
                        <SidebarMenuItem key={m.id}>
                          <SidebarMenuButton
                            isActive={m.id === active.id}
                            tooltip={
                              t(`nav.${m.id}`) === `nav.${m.id}` ? m.label : t(`nav.${m.id}`)
                            }
                            onClick={() => setActiveId(m.id)}
                          >
                            <m.icon />
                            <span>
                              {t(`nav.${m.id}`) === `nav.${m.id}` ? m.label : t(`nav.${m.id}`)}
                            </span>
                          </SidebarMenuButton>
                        </SidebarMenuItem>
                      ))}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              );
            })}
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton
                  tooltip={theme === "dark" ? "Tema terang" : "Tema gelap"}
                  onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
                >
                  {theme === "dark" ? <SunIcon /> : <MoonIcon />}
                  <span>{theme === "dark" ? t("common.theme.light") : t("common.theme.dark")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="Restart aplikasi" onClick={() => restartApp()}>
                  <RefreshCwIcon />
                  <span>Restart aplikasi</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip={t("common.about")} onClick={() => setAboutOpen(true)}>
                  <InfoIcon />
                  <span>{t("common.about")}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarFooter>
        </Sidebar>
        <SidebarInset className="flex min-h-0 flex-col overflow-hidden">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-3">
            <SidebarTrigger />
            <div className="h-4 w-px bg-border" />
            <ActiveIcon className="size-4 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate text-sm font-medium">
              {t(`nav.${active.id}`) === `nav.${active.id}` ? active.label : t(`nav.${active.id}`)}
            </span>
            <div className="ml-auto shrink-0">
              <BackgroundIndicator />
            </div>
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {hopAvailable === false && (
              <div className="p-3 pb-0 sm:px-5">
                <Alert>
                  <TriangleAlertIcon />
                  <AlertTitle>Mode Todo — opencode-hop belum terpasang</AlertTitle>
                  <AlertDescription>
                    Tugas dan Pengaturan tetap bisa dipakai secara lokal. Pasang opencode-hop lalu
                    restart aplikasi untuk membuka Chat, Ringkasan, Pemantauan, Farm, Ekstensi, Git,
                    dan Log.
                  </AlertDescription>
                </Alert>
              </div>
            )}
            {!isTauri() && (
              <div className="p-4 pb-0">
                <Alert>
                  <TriangleAlertIcon />
                  <AlertTitle>Mode browser — preview UI saja</AlertTitle>
                  <AlertDescription>
                    Command Tauri (invoke) hanya aktif di window native. Jalankan lewat{" "}
                    <code>npm run tauri dev</code>.
                  </AlertDescription>
                </Alert>
              </div>
            )}
            <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto p-3 sm:p-5">
              <ErrorBoundary>
                <Suspense fallback={viewFallback}>
                  {active.id === "chat" ? null : <ActiveView />}
                </Suspense>
              </ErrorBoundary>
              {chatMounted && ChatView && (
                <div className={active.id === "chat" ? "h-full min-h-0" : "hidden"}>
                  <ErrorBoundary>
                    <Suspense fallback={viewFallback}>
                      <ChatView />
                    </Suspense>
                  </ErrorBoundary>
                </div>
              )}
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <CommandPalette
        open={cmdOpen}
        onOpenChange={setCmdOpen}
        actions={actions}
        searchSessions={async (query) => {
          if (hopAvailable === false) return [];
          try {
            const sessions = await chatListSessions(query);
            return sessions.slice(0, 8).map((session) => ({
              id: `session-${session.id}`,
              label: session.title,
              hint: session.directory ?? session.model ?? "sesi",
              icon: MessageSquareIcon,
              run: () => {
                setActiveId("chat");
                localStorage.setItem("opencode-todo.chat.pendingSession", session.id);
                window.dispatchEvent(new Event("opencode-todo.open-session"));
              },
            }));
          } catch {
            return [];
          }
        }}
      />
      <ShortcutDialog open={shortcutsOpen} onOpenChange={setShortcutsOpen} />
    </Toaster>
  );
}
