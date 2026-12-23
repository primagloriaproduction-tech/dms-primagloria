import { describe, expect, it } from "vitest";
import { formatLongDate, getJakartaDateOnly } from "@/lib/format-date";

describe("getJakartaDateOnly", () => {
  it("memakai tanggal Asia/Jakarta, bukan UTC", () => {
    // 18:00 UTC = 01:00 hari berikutnya di Jakarta (UTC+7)
    expect(getJakartaDateOnly(new Date("2026-11-25T18:00:00Z"))).toBe("2026-11-26");
    expect(getJakartaDateOnly(new Date("2026-11-25T10:00:00Z"))).toBe("2026-11-25");
  });
});

describe("formatLongDate", () => {
  it("memformat tanggal tengah malam UTC tanpa bergeser", () => {
    expect(formatLongDate(new Date("2026-11-26T00:00:00Z"))).toBe("26 November 2026");
    expect(formatLongDate(new Date("2026-01-01T00:00:00Z"))).toBe("1 Januari 2026");
  });
});