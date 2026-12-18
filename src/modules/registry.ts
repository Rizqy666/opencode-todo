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
  { id: "overview", label: "Overview", icon: LayoutDashboard, view: OverviewView },
  { id: "chat", label: "Chat", icon: MessageSquare, view: ChatView },
  { id: "todo", label: "Todo", icon: ListTodo, view: TodoView },
  { id: "pool", label: "Pool", icon: KeyRound, view: PoolView },
  { id: "farm", label: "Farm", icon: Sprout, view: FarmView },
  { id: "extensions", label: "Extensions", icon: Puzzle, view: ExtensionsView },
  { id: "service", label: "Service", icon: Server, view: ServiceView },
  { id: "settings", label: "Settings", icon: SettingsIcon, view: SettingsView },
];
