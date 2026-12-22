import { describe, expect, it } from "vitest";

import { diffStats, parseUnifiedDiff } from "./diff";

const SAMPLE = [
  "diff --git a/a.txt b/a.txt",
  "--- a/a.txt",
  "+++ b/a.txt",
  "@@ -1,3 +1,3 @@",
  " keep",
  "-old",
  "+new",
  "+extra",
].join("\n");

describe("parseUnifiedDiff", () => {
  it("classifies lines and tracks line numbers", () => {
    const lines = parseUnifiedDiff(SAMPLE);
    expect(lines.map((line) => line.kind)).toEqual([
      "meta",
      "meta",
      "meta",
      "hunk",
      "context",
      "del",
      "add",
      "add",
    ]);
    expect(lines[4]).toMatchObject({ oldNo: 1, newNo: 1, text: "keep" });
    expect(lines[5]).toMatchObject({ oldNo: 2, newNo: null, text: "old" });
    expect(lines[6]).toMatchObject({ oldNo: null, newNo: 2, text: "new" });
    expect(lines[7]).toMatchObject({ oldNo: null, newNo: 3, text: "extra" });
  });

  it("counts added and removed lines", () => {
    expect(diffStats(SAMPLE)).toEqual({ added: 2, removed: 1 });
    expect(diffStats("")).toEqual({ added: 0, removed: 0 });
  });
});
