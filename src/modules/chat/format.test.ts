import { describe, expect, it } from "vitest";

import { splitCodeBlocks } from "./format";

describe("splitCodeBlocks", () => {
  it("returns a single text segment when there is no fence", () => {
    expect(splitCodeBlocks("halo dunia")).toEqual([{ type: "text", content: "halo dunia" }]);
  });

  it("splits text and fenced code", () => {
    const segments = splitCodeBlocks("before\n```ts\nconst a = 1;\n```\nafter");
    expect(segments).toHaveLength(3);
    expect(segments[0]).toEqual({ type: "text", content: "before\n" });
    expect(segments[1]).toEqual({ type: "code", lang: "ts", content: "const a = 1;\n" });
    expect(segments[2]).toEqual({ type: "text", content: "\nafter" });
  });
});
