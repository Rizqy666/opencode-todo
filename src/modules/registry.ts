import type { ComponentType } from "react";
import {
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  Puzzle,
  Server,
  SettingsIcon,
  Sprout,
  KeyRound,
  type LucideIcon,
} from "lucide-react";

import ChatView from "./chat/view";
import ExtensionsView from "./extensions/view";
import FarmView from "./farm/view";
import OverviewView from "./overview/view";
import ServiceView from "./service/view";
import PoolView from "./pool/view";
import SettingsView from "./settings/view";
import TodoView from "./todo/view";

export type ModuleManifest = {
  id: string;
  label: string;
  group: string;
  icon: LucideIcon;
  view: ComponentType;
};

export const modules: ModuleManifest[] = [
  { id: "overview", label: "Ringkasan", group: "Utama", icon: LayoutDashboard, view: OverviewView },
  { id: "chat", label: "Chat", group: "Utama", icon: MessageSquare, view: ChatView },
  { id: "todo", label: "Tugas", group: "Utama", icon: ListTodo, view: TodoView },
  { id: "pool", label: "Pool Akun", group: "Pemantauan", icon: KeyRound, view: PoolView },
  { id: "farm", label: "Farm", group: "Pemantauan", icon: Sprout, view: FarmView },
  { id: "service", label: "Layanan", group: "Pemantauan", icon: Server, view: ServiceView },
  { id: "extensions", label: "Ekstensi", group: "Sistem", icon: Puzzle, view: ExtensionsView },
  { id: "settings", label: "Pengaturan", group: "Sistem", icon: SettingsIcon, view: SettingsView },
];
