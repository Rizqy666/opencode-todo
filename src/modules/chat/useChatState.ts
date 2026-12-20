import { useReducer, useState } from "react";

import { isTauri } from "@/lib/invoke";
import type {
  ChatAgent,
  ChatCommand,
  ChatMessage,
  ChatSession,
  ContextUsage,
  FormInfo,
  InboxItem,
  ModelOption,
  PermissionRequest,
  SkillBundle,
  Workshop,
} from "@/lib/invoke";

export function useChatState() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(() => isTauri());
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [agents, setAgents] = useState<ChatAgent[]>([]);
  const [agent, setAgent] = useState("build");
  const [error, setError] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [usage, setUsage] = useState<ContextUsage | null>(null);
  const [activeIds, setActiveIds] = useState<string[]>([]);
  const [renameTarget, setRenameTarget] = useState<ChatSession | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ChatSession | null>(null);
  const [diffOpen, setDiffOpen] = useState(false);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [olderCursor, setOlderCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [diff, setDiff] = useState<unknown>(null);
  const [commands, setCommands] = useState<ChatCommand[]>([]);
  const [inbox, setInbox] = useState<InboxItem[]>([]);
  const [queueOpen, setQueueOpen] = useState(false);
  const [branch, setBranch] = useState("");
  const [workshops, setWorkshops] = useState<Workshop[]>([]);
  const [bundles, setBundles] = useState<SkillBundle[]>([]);
  const [workshopId, setWorkshopId] = useState<string | null>(null);
  const [workshopOpen, setWorkshopOpen] = useState(false);
  const [managerOpen, setManagerOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [backgroundOpen, setBackgroundOpen] = useState(false);
  const [sessionsOpen, setSessionsOpen] = useState(false);
  const [trashOpen, setTrashOpen] = useState(false);
  const [trashItems, setTrashItems] = useState<ChatSession[]>([]);
  const [trashLoading, setTrashLoading] = useState(false);
  const [purgeTarget, setPurgeTarget] = useState<ChatSession | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<ChatSession | null>(null);
  const [permissions, setPermissions] = useState<PermissionRequest[]>([]);
  const [forms, setForms] = useState<FormInfo[]>([]);
  const [importOpen, setImportOpen] = useState(false);
  const [models, setModels] = useState<ModelOption[]>([]);
  const [modeConfirmOpen, setModeConfirmOpen] = useState(false);
  const [, refreshMode] = useReducer((value: number) => value + 1, 0);
  const [recentSessionId, setRecentSessionId] = useState<string | null>(null);

  return {
    sessions,
    setSessions,
    loadingSessions,
    setLoadingSessions,
    search,
    setSearch,
    activeId,
    setActiveId,
    messages,
    setMessages,
    agents,
    setAgents,
    agent,
    setAgent,
    error,
    setError,
    newOpen,
    setNewOpen,
    usage,
    setUsage,
    activeIds,
    setActiveIds,
    renameTarget,
    setRenameTarget,
    deleteTarget,
    setDeleteTarget,
    diffOpen,
    setDiffOpen,
    messagesLoading,
    setMessagesLoading,
    olderCursor,
    setOlderCursor,
    loadingOlder,
    setLoadingOlder,
    diff,
    setDiff,
    commands,
    setCommands,
    inbox,
    setInbox,
    queueOpen,
    setQueueOpen,
    branch,
    setBranch,
    workshops,
    setWorkshops,
    bundles,
    setBundles,
    workshopId,
    setWorkshopId,
    workshopOpen,
    setWorkshopOpen,
    managerOpen,
    setManagerOpen,
    advancedOpen,
    setAdvancedOpen,
    backgroundOpen,
    setBackgroundOpen,
    sessionsOpen,
    setSessionsOpen,
    trashOpen,
    setTrashOpen,
    trashItems,
    setTrashItems,
    trashLoading,
    setTrashLoading,
    purgeTarget,
    setPurgeTarget,
    restoreTarget,
    setRestoreTarget,
    permissions,
    setPermissions,
    forms,
    setForms,
    importOpen,
    setImportOpen,
    models,
    setModels,
    modeConfirmOpen,
    setModeConfirmOpen,
    refreshMode,
    recentSessionId,
    setRecentSessionId,
  };
}

export type ChatState = ReturnType<typeof useChatState>;
