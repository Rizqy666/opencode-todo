import { describe, expect, it } from "vitest";
import { isHopAvailable, visibleModulesFor } from "./hopMode";

describe("isHopAvailable", () => {
  it("requires bundled binary and service config; hop db may be created on service start", () => {
    expect(isHopAvailable(null)).toBe(false);
    expect(
      isHopAvailable({
        hopBinExists: true,
        serviceFileExists: true,
        hopDbExists: true,
      } as never),
    ).toBe(true);
    expect(
      isHopAvailable({
        hopBinExists: true,
        serviceFileExists: true,
        hopDbExists: false,
      } as never),
    ).toBe(true);
    expect(
      isHopAvailable({
        hopBinExists: true,
        serviceFileExists: false,
        hopDbExists: true,
      } as never),
    ).toBe(false);
  });
});

describe("visibleModulesFor", () => {
  const list = [{ id: "overview" }, { id: "chat" }, { id: "todo" }, { id: "settings" }];

  it("keeps all modules when hop is available", () => {
    expect(visibleModulesFor(list, true)).toEqual(list);
  });

  it("keeps only todo and settings when hop is missing", () => {
    expect(visibleModulesFor(list, false).map((item) => item.id)).toEqual(["todo", "settings"]);
  });
});
