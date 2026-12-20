import { describe, expect, it } from "vitest";

import { fallbackCandidates, isFallbackError, parseModelValue } from "./modelRouting";

describe("model routing", () => {
  it("parses provider/model and optional variant", () => {
    expect(parseModelValue("tokenharbor/deepseek-v4.1-flash:free")).toEqual({
      providerId: "tokenharbor",
      modelId: "deepseek-v4.1-flash:free",
      variant: undefined,
    });
    expect(parseModelValue("openai/gpt-5#high")).toEqual({
      providerId: "openai",
      modelId: "gpt-5",
      variant: "high",
    });
    expect(parseModelValue("tanpa-slash")).toBeNull();
    expect(parseModelValue("")).toBeNull();
  });

  it("detects fallback-worthy errors", () => {
    expect(isFallbackError("http error: service membalas HTTP 429")).toBe(true);
    expect(isFallbackError("rate limit exceeded")).toBe(true);
    expect(isFallbackError("invalid input: session id tidak valid")).toBe(false);
  });

  it("splits fallback list by comma or whitespace", () => {
    expect(fallbackCandidates("a/x, b/y\n c/z#max")).toEqual(["a/x", "b/y", "c/z#max"]);
  });
});
