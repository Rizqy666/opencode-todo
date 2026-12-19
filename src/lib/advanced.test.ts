import { describe, expect, it } from "vitest";

import { effectiveMcp, effectivePlugins, effectiveSkills, normalizeAdvanced } from "./advanced";
import type { SkillBundle, WorkshopAdvanced } from "@/lib/invoke";

const caveman: SkillBundle = {
  id: "caveman",
  name: "Caveman",
  description: "",
  builtin: true,
  skills: [{ skillId: "caveman", source: "juliusbrussee/caveman" }],
  mcp: [],
  plugins: [],
};

const berpikir: SkillBundle = {
  id: "berpikir-jelas",
  name: "Berpikir Jelas",
  description: "",
  builtin: true,
  skills: [{ skillId: "systematic-debugging", source: "obra/superpowers" }],
  mcp: [{ name: "sequential-thinking" }],
  plugins: ["plugin-x"],
};

function advanced(overrides: Partial<WorkshopAdvanced> = {}): WorkshopAdvanced {
  return normalizeAdvanced({
    mcp: ["existing-mcp"],
    skills: ["existing-skill"],
    plugins: ["plugin-base"],
    ...overrides,
  });
}

describe("advanced bundle resolution", () => {
  it("normalizes missing bundles safely", () => {
    expect(normalizeAdvanced({ skills: ["a"] }).bundles).toEqual([]);
  });

  it("merges multiple selected bundles freely", () => {
    const value = advanced({ bundles: ["caveman", "berpikir-jelas"] });
    expect(effectiveSkills(value, [caveman, berpikir])).toEqual([
      "existing-skill",
      "caveman",
      "systematic-debugging",
    ]);
    expect(effectiveMcp(value, [caveman, berpikir])).toEqual([
      "existing-mcp",
      "sequential-thinking",
    ]);
    expect(effectivePlugins(value, [caveman, berpikir])).toEqual(["plugin-base", "plugin-x"]);
  });

  it("ignores unknown bundle ids", () => {
    const value = advanced({ bundles: ["missing"] });
    expect(effectiveSkills(value, [caveman])).toEqual(["existing-skill"]);
  });
});
