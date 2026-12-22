import { lazy, type ComponentType } from "react";
import {
  Activity,
  BotIcon,
  CalendarClock,
  GitBranch,
  LayoutDashboard,
  ListTodo,
  MessageSquare,
  Puzzle,
  ScrollText,
  SettingsIcon,
  SproutIcon,
  type LucideIcon,
} from "lucide-react";

const OverviewView = lazy(() => import("./overview/view"));
const ChatView = lazy(() => import("./chat/view"));
const TodoView = lazy(() => import("./todo/view"));
const MonitorView = lazy(() => import("./monitor/view"));
const FarmView = lazy(() => import("./farm/view"));
const GretongView = lazy(() => import("./gretong/view"));
const CronView = lazy(() => import("./cron/view"));
const ExtensionsView = lazy(() => import("./extensions/view"));
const SettingsView = lazy(() => import("./settings/view"));
const LogsView = lazy(() => import("./logs/view"));
const GitView = lazy(() => import("./git/view"));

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
  { id: "monitor", label: "Pemantauan", group: "Pemantauan", icon: Activity, view: MonitorView },
  { id: "farm", label: "Farm TH", group: "Pemantauan", icon: SproutIcon, view: FarmView },
  { id: "gretong", label: "Gretong", group: "Pemantauan", icon: BotIcon, view: GretongView },
  { id: "cron", label: "Jadwal & Cron", group: "Pemantauan", icon: CalendarClock, view: CronView },
  { id: "extensions", label: "Ekstensi", group: "Sistem", icon: Puzzle, view: ExtensionsView },
  { id: "git", label: "Git", group: "Sistem", icon: GitBranch, view: GitView },
  { id: "logs", label: "Log", group: "Sistem", icon: ScrollText, view: LogsView },
  { id: "settings", label: "Pengaturan", group: "Sistem", icon: SettingsIcon, view: SettingsView },
];
