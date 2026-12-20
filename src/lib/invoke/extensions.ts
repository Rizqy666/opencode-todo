import { invoke } from "@tauri-apps/api/core";

export type SkillInfo = {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
};

export type McpInfo = {
  name: string;
  title: string | null;
  status: string;
  connected: boolean;
};

export type PluginInfo = {
  id: string;
  source: string;
  features: string[];
  status: string;
};

export type PluginConfigEntry = {
  package: string;
  enabled: boolean;
};

export type SkillAudit = {
  provider: string;
  status: string;
};

export type AgentInfo = {
  id: string;
  name: string;
  description: string | null;
  mode: string | null;
  enabled: boolean;
};

export type CommandInfo = {
  id: string;
  name: string;
  description: string | null;
  enabled: boolean;
};

export type ExtensionsStatus = {
  skills: SkillInfo[];
  mcp: McpInfo[];
  plugins: PluginInfo[];
  pluginConfig: PluginConfigEntry[];
  agents: AgentInfo[];
  commands: CommandInfo[];
  disabledDir: string;
};

export type AddMcpInput = {
  name: string;
  url?: string;
  command?: string[];
  env?: string[];
  headers?: string[];
};

export function addMcp(input: AddMcpInput): Promise<string> {
  return invoke<string>("extensions_add_mcp", { ...input });
}

export function togglePlugin(pkg: string, enabled: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_plugin", { package: pkg, enabled });
}

export function skillAudit(source: string, skillId: string): Promise<SkillAudit[]> {
  return invoke<SkillAudit[]>("extensions_skill_audit", { source, skillId });
}

export function getExtensionsStatus(): Promise<ExtensionsStatus> {
  return invoke<ExtensionsStatus>("extensions_status");
}

export function toggleSkill(id: string, enabled: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_skill", { id, enabled });
}

export function toggleAgent(id: string, enabled: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_agent", { id, enabled });
}

export function toggleCommand(id: string, enabled: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_command", { id, enabled });
}

export function toggleMcp(name: string, connect: boolean): Promise<void> {
  return invoke<void>("extensions_toggle_mcp", { name, connect });
}

export type SkillsShResult = {
  id: string;
  name: string;
  source: string;
  skillId: string;
  installs: number;
};

export type InstallResult = {
  path: string;
  files: number;
};

export function searchSkillsSh(query: string, limit = 20): Promise<SkillsShResult[]> {
  return invoke<SkillsShResult[]>("extensions_search_skills", { query, limit });
}

export function installSkillSh(source: string, skillId: string): Promise<InstallResult> {
  return invoke<InstallResult>("extensions_install_skill", { source, skillId });
}

export type BundleSkill = {
  skillId: string;
  source: string;
};

export type BundleMcp = {
  name: string;
  command?: string[] | null;
};

export type SkillBundle = {
  id: string;
  name: string;
  description: string;
  builtin: boolean;
  skills: BundleSkill[];
  mcp: BundleMcp[];
  plugins: string[];
};

export type BundleApplyResult = {
  skills: string[];
  mcp: string[];
  plugins: string[];
  messages: string[];
  installed: boolean;
};

export function extensionsBundles(): Promise<SkillBundle[]> {
  return invoke<SkillBundle[]>("extensions_bundles");
}

export function extensionsSaveBundle(bundle: SkillBundle): Promise<SkillBundle[]> {
  return invoke<SkillBundle[]>("extensions_save_bundle", { bundle });
}

export function extensionsDeleteBundle(id: string): Promise<SkillBundle[]> {
  return invoke<SkillBundle[]>("extensions_delete_bundle", { id });
}

export function extensionsApplyBundle(id: string): Promise<BundleApplyResult> {
  return invoke<BundleApplyResult>("extensions_apply_bundle", { id });
}

export function trendingSkillsSh(): Promise<SkillsShResult[]> {
  return invoke<SkillsShResult[]>("extensions_trending_skills");
}

export function importSkillFile(path: string): Promise<string> {
  return invoke<string>("extensions_import_skill", { path });
}

export function importConfigFile(path: string, kind: "mcp" | "plugins"): Promise<string[]> {
  return invoke<string[]>("extensions_import_config", { path, kind });
}
