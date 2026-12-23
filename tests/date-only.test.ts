import { describe, expect, it } from "vitest";
import { formatDateOnly, parseDateOnly } from "@/lib/date-only";

describe("parseDateOnly", () => {
  it("mengubah tanggal valid menjadi tengah malam UTC", () => {
    expect(parseDateOnly("2026-11-26")?.toISOString()).toBe("2026-11-26T00:00:00.000Z");
  });

  it.each(["", "26-11-2026", "2026-13-01", "2026-02-30", "2026-11-26T10:00", "abc"])(
    "menolak %s",
    (value) => {
      expect(parseDateOnly(value)).toBeNull();
    },
  );

  it("menerima 29 Februari hanya di tahun kabisat", () => {
    expect(parseDateOnly("2028-02-29")).not.toBeNull();
    expect(parseDateOnly("2026-02-29")).toBeNull();
  });
});

describe("formatDateOnly", () => {
  it("membalik parseDateOnly", () => {
    expect(formatDateOnly(new Date("2026-11-26T00:00:00Z"))).toBe("2026-11-26");
  });
});