import type { AppInfo } from "@/lib/invoke";

const TODO_ONLY_MODULE_IDS = new Set(["todo", "settings"]);

export function isHopAvailable(info: AppInfo | null | undefined): boolean {
  return Boolean(info?.hopBinExists && info.serviceFileExists && info.hopDbExists);
}

export function visibleModulesFor<T extends { id: string }>(
  list: T[],
  hopAvailable: boolean,
): T[] {
  return hopAvailable ? list : list.filter((item) => TODO_ONLY_MODULE_IDS.has(item.id));
}
