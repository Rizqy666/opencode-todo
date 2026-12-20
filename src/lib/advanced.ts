import type { SkillBundle, WorkshopAdvanced } from "@/lib/invoke";

export function normalizeAdvanced(
  input: Partial<WorkshopAdvanced> | null | undefined,
): WorkshopAdvanced {
  return {
    mcp: [...(input?.mcp ?? [])],
    skills: [...(input?.skills ?? [])],
    plugins: [...(input?.plugins ?? [])],
    bundles: [...(input?.bundles ?? [])],
    mode: input?.mode === "redteam" ? "redteam" : undefined,
    memoryProjects: [...(input?.memoryProjects ?? [])],
  };
}

export function selectedBundles(
  advanced: WorkshopAdvanced | null | undefined,
  bundles: SkillBundle[],
): SkillBundle[] {
  const ids = advanced?.bundles ?? [];
  return bundles.filter((bundle) => ids.includes(bundle.id));
}

export function effectiveSkills(
  advanced: WorkshopAdvanced | null | undefined,
  bundles: SkillBundle[],
): string[] {
  const result = [...(advanced?.skills ?? [])];
  for (const bundle of selectedBundles(advanced, bundles)) {
    for (const item of bundle.skills) {
      if (!result.includes(item.skillId)) result.push(item.skillId);
    }
  }
  return result;
}

export function effectiveMcp(
  advanced: WorkshopAdvanced | null | undefined,
  bundles: SkillBundle[],
): string[] {
  const result = [...(advanced?.mcp ?? [])];
  for (const bundle of selectedBundles(advanced, bundles)) {
    for (const item of bundle.mcp) {
      if (!result.includes(item.name)) result.push(item.name);
    }
  }
  return result;
}

export function effectivePlugins(
  advanced: WorkshopAdvanced | null | undefined,
  bundles: SkillBundle[],
): string[] {
  const result = [...(advanced?.plugins ?? [])];
  for (const bundle of selectedBundles(advanced, bundles)) {
    for (const item of bundle.plugins) {
      if (!result.includes(item)) result.push(item);
    }
  }
  return result;
}
