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
  icon: LucideIcon;
  view: ComponentType;
};

export const modules: ModuleManifest[] = [
  { id: "overview", label: "Ringkasan", icon: LayoutDashboard, view: OverviewView },
  { id: "chat", label: "Chat", icon: MessageSquare, view: ChatView },
  { id: "todo", label: "Tugas", icon: ListTodo, view: TodoView },
  { id: "pool", label: "Pool", icon: KeyRound, view: PoolView },
  { id: "farm", label: "Farm", icon: Sprout, view: FarmView },
  { id: "extensions", label: "Ekstensi", icon: Puzzle, view: ExtensionsView },
  { id: "service", label: "Layanan", icon: Server, view: ServiceView },
  { id: "settings", label: "Pengaturan", icon: SettingsIcon, view: SettingsView },
];
