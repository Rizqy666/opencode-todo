import { describe, expect, it } from "vitest";

import {
  modeDirective,
  modeFromAdvanced,
  parseAgentMode,
  sessionModeKey,
  sessionModeSentKey,
  withModeSkills,
} from "./agent-mode";

describe("agent mode", () => {
  it("parses unknown values as calm", () => {
    expect(parseAgentMode(null)).toBe("calm");
    expect(parseAgentMode("redteam")).toBe("redteam");
    expect(parseAgentMode("whatever")).toBe("calm");
  });

  it("reads mode from workshop advanced", () => {
    expect(modeFromAdvanced(null)).toBe("calm");
    expect(
      modeFromAdvanced({
        mcp: [],
        skills: [],
        plugins: [],
        bundles: [],
        memoryProjects: [],
        mode: "redteam",
      }),
    ).toBe("redteam");
  });

  it("attaches red-team skill only in redteam mode", () => {
    expect(withModeSkills(["a"], "calm")).toEqual(["a"]);
    expect(withModeSkills(["a"], "redteam")).toEqual(["a", "red-team"]);
    expect(withModeSkills(["red-team"], "redteam")).toEqual(["red-team"]);
  });

  it("builds distinct directives", () => {
    expect(modeDirective("redteam", "D:/target")).toContain("BRUTAL");
    expect(modeDirective("calm")).toContain("KALEM");
  });

  it("separates desired mode state from injected directive signature", () => {
    expect(sessionModeKey("ses_1")).not.toBe(sessionModeSentKey("ses_1"));
  });
});
