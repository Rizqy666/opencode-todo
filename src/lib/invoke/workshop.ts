import { invoke } from "@tauri-apps/api/core";

export type WorkshopAdvanced = {
  mcp: string[];
  skills: string[];
  plugins: string[];
  bundles: string[];
  mode?: "redteam" | null;
  memoryProjects: string[];
  permissionPreset?: "ask" | "allow_edits" | "allow_all" | null;
};

export type Workshop = {
  id: string;
  name: string;
  path: string;
  advanced: WorkshopAdvanced | null;
};

export function workshopList(): Promise<Workshop[]> {
  return invoke<Workshop[]>("workshop_list");
}

export function workshopAdd(
  name: string,
  path: string,
  advanced?: WorkshopAdvanced | null,
): Promise<Workshop> {
  return invoke<Workshop>("workshop_add", { name, path, advanced: advanced ?? null });
}

export function workshopApplyConfig(id: string): Promise<string> {
  return invoke<string>("workshop_apply_config", { id });
}

export function workshopUpdate(
  id: string,
  name: string,
  path: string,
  advanced?: WorkshopAdvanced | null,
): Promise<Workshop> {
  return invoke<Workshop>("workshop_update", { id, name, path, advanced: advanced ?? null });
}

export function workshopRemove(id: string): Promise<void> {
  return invoke<void>("workshop_remove", { id });
}
