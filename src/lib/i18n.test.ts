import { describe, expect, it } from "vitest";

import { translate } from "./i18n";

describe("translate", () => {
  it("returns Indonesian and English labels", () => {
    expect(translate("id", "nav.overview")).toBe("Ringkasan");
    expect(translate("en", "nav.overview")).toBe("Overview");
  });

  it("falls back to the key when missing", () => {
    expect(translate("en", "tidak.ada")).toBe("tidak.ada");
  });
});
