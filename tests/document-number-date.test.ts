import { describe, expect, it } from "vitest";
import { partsFromDocumentDate } from "@/features/numbering/document-number";

describe("partsFromDocumentDate", () => {
  it("membaca tahun dan bulan dari tanggal tengah malam UTC", () => {
    expect(partsFromDocumentDate(new Date("2026-11-26T00:00:00Z"))).toEqual({ year: 2026, month: 11 });
  });

  it("tidak bergeser di batas bulan dan tahun", () => {
    expect(partsFromDocumentDate(new Date("2026-12-31T00:00:00Z"))).toEqual({ year: 2026, month: 12 });
    expect(partsFromDocumentDate(new Date("2027-01-01T00:00:00Z"))).toEqual({ year: 2027, month: 1 });
  });
});