import type { ComponentType } from "react";
import { LayoutDashboard, ListTodo, MessageSquare, Server, type LucideIcon } from "lucide-react";

import ChatView from "./chat/view";
import OverviewView from "./overview/view";
import ServiceView from "./service/view";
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
  { id: "service", label: "Service", icon: Server, view: ServiceView },
];
