import { open } from "@tauri-apps/plugin-dialog";

export async function pickFolder(title = "Pilih folder"): Promise<string | null> {
  const result = await open({ directory: true, multiple: false, title });
  return typeof result === "string" ? result : null;
}

export async function pickFile(
  title = "Pilih file",
  extensions: string[] = ["md", "json", "txt"],
): Promise<string | null> {
  const result = await open({
    directory: false,
    multiple: false,
    title,
    filters: [{ name: "Skill / config", extensions }],
  });
  return typeof result === "string" ? result : null;
}
