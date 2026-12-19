import { describe, expect, it } from "vitest";

import { parseLine } from "./parse";

describe("parseLine", () => {
  it("parses structured hop log lines", () => {
    const line = parseLine(
      'timestamp=2026-12-19T03:33:25.191Z level=INFO run=abc message="cli starting" version=2.5.1 local=false',
    );
    expect(line.level).toBe("INFO");
    expect(line.message).toBe("cli starting");
    expect(line.details).toContain("version: 2.5.1");
    expect(line.time).not.toBe("");
  });

  it("parses farm runner lines", () => {
    const line = parseLine("[2026-12-19T03:33:24.902Z] INGEST +1 -> pool total thk=1272");
    expect(line.message).toContain("INGEST +1");
  });

  it("falls back to raw text for plain lines", () => {
    const line = parseLine("plain line without structure");
    expect(line.message).toBe("plain line without structure");
    expect(line.level).toBe("");
  });
});
