import { describe, expect, it } from "vitest";

import { translate } from "./i18n";
import { EN_PHRASES } from "./i18n-phrases";
import { translatePattern } from "./i18n-patterns";

describe("translate", () => {
  it("returns Indonesian and English labels", () => {
    expect(translate("id", "nav.overview")).toBe("Ringkasan");
    expect(translate("en", "nav.overview")).toBe("Overview");
  });

  it("falls back to the key when missing", () => {
    expect(translate("en", "tidak.ada")).toBe("tidak.ada");
  });

  it("covers page phrases in English", () => {
    expect(EN_PHRASES["Farm direstart otomatis"]).toBe("Farm restarted automatically");
    expect(EN_PHRASES["Buat paket custom"]).toBe("Create custom pack");
    expect(
      EN_PHRASES[
        "Pantau scheduled task Windows (cron job) yang jalan dan akan datang, plus log cron."
      ],
    ).toContain("Monitor Windows scheduled tasks");
  });

  it("translates dynamic patterns", () => {
    expect(translatePattern("tiap 5 mnt")).toBe("every 5 min");
    expect(translatePattern("Paket Caveman diterapkan")).toBe("Pack Caveman applied");
    expect(translatePattern("12 mnt lalu")).toBe("12 min ago");
    expect(translatePattern("tidak cocok")).toBeNull();
  });
});
