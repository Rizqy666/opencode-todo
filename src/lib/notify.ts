import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";

import { isTauri } from "./invoke";

let granted: boolean | null = null;

export async function notify(title: string, body: string): Promise<void> {
  if (!isTauri()) return;
  try {
    if (granted === null) {
      granted = await isPermissionGranted();
      if (!granted) {
        granted = (await requestPermission()) === "granted";
      }
    }
    if (granted) sendNotification({ title, body });
  } catch {
    granted = false;
  }
}
