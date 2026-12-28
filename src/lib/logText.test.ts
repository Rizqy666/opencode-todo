import { describe, expect, it } from "vitest";

import { explainLine, summarizeLogLines } from "./logText";

describe("explainLine", () => {
  it("explains failed session lines", () => {
    const line = explainLine("Failed to drain Session: upstream refused");
    expect(line.title).toBe("Sesi gagal diproses");
    expect(line.tone).toBe("error");
  });

  it("explains gretong farm events", () => {
    const line = explainLine("evt-farm-failed class=Unknown reason=verification was refused");
    expect(line.title).toBe("Farm Gretong gagal");
    expect(line.hint).toContain("verification was refused");
    expect(line.tone).toBe("error");
  });

  it("summarizes tones", () => {
    const summary = summarizeLogLines([
      "Failed to drain Session: upstream refused",
      "Free allowance isn't available",
    ]);
    expect(summary.total).toBe(2);
    expect(summary.error).toBe(1);
    expect(summary.warn).toBe(1);
  });
});
