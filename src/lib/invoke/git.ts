import { invoke } from "@tauri-apps/api/core";

export type GitFile = {
  path: string;
  status: string;
  staged: boolean;
};

export type GitStatus = {
  isRepo: boolean;
  branch: string;
  files: GitFile[];
};

export type GitResult = {
  ok: boolean;
  output: string;
};

export function gitStatus(directory: string): Promise<GitStatus> {
  return invoke<GitStatus>("git_status", { directory });
}

export function gitDiff(directory: string, path: string, staged: boolean): Promise<string> {
  return invoke<string>("git_diff", { directory, path, staged });
}

export function gitStage(directory: string, paths: string[]): Promise<GitResult> {
  return invoke<GitResult>("git_stage", { directory, paths });
}

export function gitUnstage(directory: string, paths: string[]): Promise<GitResult> {
  return invoke<GitResult>("git_unstage", { directory, paths });
}

export function gitCommit(directory: string, message: string): Promise<GitResult> {
  return invoke<GitResult>("git_commit", { directory, message });
}

export function gitRestore(directory: string, path: string): Promise<GitResult> {
  return invoke<GitResult>("git_restore", { directory, path });
}
