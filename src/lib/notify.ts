import {
  isPermissionGranted,
  requestPermission,
  sendNotification,
} from "@tauri-apps/plugin-notification";

import { isTauri } from "./invoke";
import { translateText } from "./i18n";
import { getSettings } from "./settings";

let granted: boolean | null = null;

export async function notify(title: string, body: string): Promise<void> {
  if (!isTauri()) return;
  const language = getSettings().language === "en" ? "en" : "id";
  const localizedTitle = translateText(language, title);
  const localizedBody = translateText(language, body);
  try {
    if (granted === null) {
      granted = await isPermissionGranted();
      if (!granted) {
        granted = (await requestPermission()) === "granted";
      }
    }
    if (granted) sendNotification({ title: localizedTitle, body: localizedBody });
  } catch {
    granted = false;
  }
}
