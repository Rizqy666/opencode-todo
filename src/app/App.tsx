import { useState } from "react";
import { InfoIcon, TriangleAlertIcon } from "lucide-react";

import { AboutDialog } from "@/components/AboutDialog";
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
import { Toaster } from "@/components/ui/toast";
import appIcon from "@/assets/app-icon.svg";
import { isTauri } from "@/lib/invoke";
import { modules } from "@/modules/registry";

export default function App() {
  const [activeId, setActiveId] = useState(modules[0].id);
  const [aboutOpen, setAboutOpen] = useState(false);
  const active = modules.find((m) => m.id === activeId) ?? modules[0];
  const ActiveView = active.view;
  const ActiveIcon = active.icon;

  return (
    <Toaster>
      <SidebarProvider className="h-full min-h-0">
        <Sidebar collapsible="icon">
          <SidebarHeader>
            <div className="flex items-center gap-2 px-1 py-1">
              <img
                src={appIcon}
                alt="opencode-todo"
                className="size-8 shrink-0 rounded-lg ring-1 ring-foreground/10"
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
            <SidebarGroup>
              <SidebarGroupLabel>Workspace</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {modules.map((m) => (
                    <SidebarMenuItem key={m.id}>
                      <SidebarMenuButton
                        isActive={m.id === active.id}
                        tooltip={m.label}
                        onClick={() => setActiveId(m.id)}
                      >
                        <m.icon />
                        <span>{m.label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          </SidebarContent>
          <SidebarFooter>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip="About" onClick={() => setAboutOpen(true)}>
                  <InfoIcon />
                  <span>About</span>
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
            <span className="text-sm font-medium">{active.label}</span>
          </header>
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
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
            <div className="min-h-0 flex-1 overflow-auto p-5">
              <ActiveView />
            </div>
          </div>
        </SidebarInset>
      </SidebarProvider>
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
    </Toaster>
  );
}
