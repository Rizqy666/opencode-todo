import { useSyncExternalStore } from "react";

export type ReasoningMode = "expanded" | "preview" | "headline";
export type BlockMode = "expanded" | "collapsed";

export type AppSettings = {
  username: string;
  fontSize: number;
  cycleReasoningShiftTab: boolean;
  showShortcutHints: boolean;
  showTokenThroughput: boolean;
  showAutoApprovalReason: boolean;
  reasoningBlocks: ReasoningMode;
  terminalBlocks: BlockMode;
  codeEditBlocks: BlockMode;
  mcpToolBlocks: BlockMode;
  preset: string;
  dailyBackup: boolean;
  budgetUsd: number;
  resumeQueue: boolean;
  autoRestartFarm: boolean;
  defaultMcp: string[];
  defaultSkills: string[];
  defaultPlugins: string[];
  defaultBundles: string[];
  activeDevPreset: string;
  defaultMode: "calm" | "redteam";
  defaultModel: string;
  defaultModelVariant: string;
  fallbackModels: string;
  dailyBudgetUsd: number;
  autoMemory: boolean;
  todoTimeoutMinutes: number;
  autoCompactPercent: number;
  language: "id" | "en";
};

export const DEFAULT_SETTINGS: AppSettings = {
  username: "",
  fontSize: 13,
  cycleReasoningShiftTab: true,
  showShortcutHints: true,
  showTokenThroughput: true,
  showAutoApprovalReason: false,
  reasoningBlocks: "preview",
  terminalBlocks: "collapsed",
  codeEditBlocks: "collapsed",
  mcpToolBlocks: "collapsed",
  preset: "comfortable",
  dailyBackup: true,
  budgetUsd: 0,
  resumeQueue: true,
  autoRestartFarm: true,
  defaultMcp: [],
  defaultSkills: [],
  defaultPlugins: [],
  defaultBundles: [],
  activeDevPreset: "",
  defaultMode: "calm",
  defaultModel: "",
  defaultModelVariant: "",
  fallbackModels: "",
  dailyBudgetUsd: 0,
  autoMemory: false,
  todoTimeoutMinutes: 30,
  autoCompactPercent: 70,
  language: "id",
};

const STORAGE_KEY = "opencode-todo.settings.v1";
const LEGACY_DEFAULT_MODEL = "tokenharbor/deepseek-v4.1-flash:free";
const listeners = new Set<() => void>();

function read(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    if (parsed.defaultModel === LEGACY_DEFAULT_MODEL) {
      parsed.defaultModel = "";
    }
    if (parsed.username === "Bian") parsed.username = "";
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

let current = read();

function emit() {
  for (const listener of listeners) listener();
}

export function getSettings(): AppSettings {
  return current;
}

export function setSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
  current = { ...current, [key]: value };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore quota errors
  }
  emit();
}

export function applyPreset(preset: "comfortable" | "compact") {
  current =
    preset === "compact"
      ? {
          ...current,
          preset,
          fontSize: 12,
          reasoningBlocks: "headline",
          terminalBlocks: "collapsed",
          codeEditBlocks: "collapsed",
          mcpToolBlocks: "collapsed",
          showShortcutHints: false,
        }
      : {
          ...current,
          preset,
          fontSize: 13,
          reasoningBlocks: "preview",
          terminalBlocks: "collapsed",
          codeEditBlocks: "collapsed",
          mcpToolBlocks: "collapsed",
          showShortcutHints: true,
        };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // ignore
  }
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function useAppSettings(): AppSettings {
  return useSyncExternalStore(subscribe, getSettings, getSettings);
}

export function hydrateSettings(raw: string | null) {
  if (!raw) return;
  try {
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    if (parsed.defaultModel === LEGACY_DEFAULT_MODEL) {
      parsed.defaultModel = "";
    }
    if (parsed.username === "Bian") parsed.username = "";
    current = { ...DEFAULT_SETTINGS, ...current, ...parsed };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    emit();
  } catch {
    // ignore invalid backup
  }
}
