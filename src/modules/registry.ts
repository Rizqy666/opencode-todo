import { lazy, type ComponentType } from "react";
import {
  KeyRound,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  Puzzle,
  ScrollText,
  Server,
  SettingsIcon,
  Sprout,
  type LucideIcon,
} from "lucide-react";

const OverviewView = lazy(() => import("./overview/view"));
const ChatView = lazy(() => import("./chat/view"));
const TodoView = lazy(() => import("./todo/view"));
const PoolView = lazy(() => import("./pool/view"));
const FarmView = lazy(() => import("./farm/view"));
const ServiceView = lazy(() => import("./service/view"));
const ExtensionsView = lazy(() => import("./extensions/view"));
const SettingsView = lazy(() => import("./settings/view"));
const LogsView = lazy(() => import("./logs/view"));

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
  { id: "logs", label: "Log", group: "Sistem", icon: ScrollText, view: LogsView },
  { id: "settings", label: "Pengaturan", group: "Sistem", icon: SettingsIcon, view: SettingsView },
];
