import { describe, expect, it } from "vitest";

import { explainLine, summarizeLogLines } from "./logText";

describe("explainLine", () => {
  it("explains farm ingest lines", () => {
    const line = explainLine("[2026-12-19T03:33:24.902Z] INGEST +1 -> pool total thk=1272");
    expect(line.title).toBe("1 key baru masuk pool");
    expect(line.hint).toContain("1272");
    expect(line.tone).toBe("ok");
  });

  it("explains throwaway rejection", () => {
    const line = explainLine(
      '[2026-12-19T03:33:24.902Z] TRY 1 mailbox skipped: Error: signup rejected: {"error":"Please sign up with a personal or work email, not a throwaway address."}',
    );
    expect(line.title).toContain("domain email dianggap sementara");
    expect(line.tone).toBe("warn");
  });

  it("explains gretong farm failures", () => {
    const line = explainLine("evt-farm-failed class=Unknown reason=mailbox refused the request");
    expect(line.title).toBe("Farm Gretong gagal");
    expect(line.hint).toContain("mailbox refused the request");
    expect(line.tone).toBe("error");
  });

  it("summarizes tones", () => {
    const summary = summarizeLogLines([
      "evt-farm-failed class=Unknown reason=mailbox refused the request",
      "[2026-12-19T03:33:24.902Z] INGEST +1 -> pool total thk=1272",
    ]);
    expect(summary.total).toBe(2);
    expect(summary.error).toBe(1);
    expect(summary.ok).toBe(1);
  });
});