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
  SearchHit,
  SkillBundle,
  Workshop,
} from "@/lib/invoke";

export function useChatState() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(() => isTauri());
  const [search, setSearch] = useState("");
  const [messageHits, setMessageHits] = useState<SearchHit[]>([]);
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
  const [artifactOpen, setArtifactOpen] = useState(false);
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [memoryOpen, setMemoryOpen] = useState(false);
  const [promptsOpen, setPromptsOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [hooksOpen, setHooksOpen] = useState(false);
  const [splitId, setSplitId] = useState<string | null>(null);
  const [variant, setVariant] = useState("");

  return {
    sessions,
    setSessions,
    loadingSessions,
    setLoadingSessions,
    search,
    setSearch,
    messageHits,
    setMessageHits,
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
    artifactOpen,
    setArtifactOpen,
    terminalOpen,
    setTerminalOpen,
    filesOpen,
    setFilesOpen,
    memoryOpen,
    setMemoryOpen,
    promptsOpen,
    setPromptsOpen,
    compareOpen,
    setCompareOpen,
    hooksOpen,
    setHooksOpen,
    splitId,
    setSplitId,
    variant,
    setVariant,
  };
}

export type ChatState = ReturnType<typeof useChatState>;
