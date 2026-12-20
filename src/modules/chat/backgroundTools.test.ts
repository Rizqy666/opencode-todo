import { describe, expect, it } from "vitest";

import { backgroundTotal, classifyTool, countActiveTools } from "./backgroundTools";

describe("classifyTool", () => {
  it("maps script and shell tool names", () => {
    expect(classifyTool("execute")).toBe("script");
    expect(classifyTool("Shell")).toBe("shell");
    expect(classifyTool("read")).toBe("other");
    expect(classifyTool(null)).toBe("other");
  });
});

describe("countActiveTools", () => {
  it("counts only running or pending tool parts", () => {
    const counts = countActiveTools([
      { kind: "tool", status: "running", name: "execute" },
      { kind: "tool", status: "pending", name: "shell" },
      { kind: "tool", status: "completed", name: "execute" },
      { kind: "text", status: null, name: null },
      { kind: "tool", status: "running", name: "read" },
    ]);
    expect(counts).toEqual({ scripts: 1, shells: 1 });
  });
});

describe("backgroundTotal", () => {
  it("sums script, shell, and session counts", () => {
    expect(backgroundTotal({ scripts: 1, shells: 2, sessions: 1 })).toBe(4);
  });
});
