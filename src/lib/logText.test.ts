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

  it("explains gretong model call success", () => {
    const line = explainLine(
      "2026-12-22T15:08:58.262Z model=@grt/deepseek-v4.1-flash raw=deepseek-v4.1-flash:free status=200 OK latency_ms=1548 host=tokenharbor.ai",
    );
    expect(line.title).toBe("Model @grt/deepseek-v4.1-flash berhasil (200 OK)");
    expect(line.hint).toContain("1548");
    expect(line.tone).toBe("ok");
  });

  it("explains gretong model call errors", () => {
    const line = explainLine(
      '2026-12-22T15:00:16.220Z model=@grt/deepseek-v4.1-flash raw=deepseek-v4.1-flash:free status=400 ERROR latency_ms=812 error="Could not parse JSON body." host=tokenharbor.ai',
    );
    expect(line.title).toBe("Model @grt/deepseek-v4.1-flash gagal (400)");
    expect(line.hint).toContain("Could not parse JSON body.");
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