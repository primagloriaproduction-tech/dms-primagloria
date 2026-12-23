import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { toLetterheadView, type LetterheadRecordForView } from "@/features/letterheads/letterhead.mapper";
import {
  letterheadSettingsSchema,
  letterheadUploadSchema,
} from "@/features/letterheads/schemas/letterhead.schema";

describe("letterheadSettingsSchema", () => {
  const valid = {
    name: "Kop Utama",
    widthMm: "170",
    alignment: "CENTER",
    marginTopMm: "10",
    gapBottomMm: "8.5",
  };

  it("menerima pengaturan valid", () => {
    expect(letterheadSettingsSchema.safeParse(valid).success).toBe(true);
  });

  it.each([
    ["lebar di bawah batas", { widthMm: "10" }],
    ["lebar melebihi lebar kertas", { widthMm: "211" }],
    ["margin atas melebihi batas", { marginTopMm: "101" }],
    ["angka berkoma", { gapBottomMm: "8,5" }],
    ["angka bukan numerik", { widthMm: "lebar" }],
    ["posisi tidak dikenal", { alignment: "BAWAH" }],
    ["nama kosong", { name: "  " }],
  ] as const)("menolak %s", (_label, overrides) => {
    expect(letterheadSettingsSchema.safeParse({ ...valid, ...overrides }).success).toBe(false);
  });
});

describe("letterheadUploadSchema", () => {
  it("mewajibkan nama untuk kop library", () => {
    expect(
      letterheadUploadSchema.safeParse({ name: "", scope: "LIBRARY", makeDefault: false }).success,
    ).toBe(false);
    expect(
      letterheadUploadSchema.safeParse({ name: "Kop A", scope: "LIBRARY", makeDefault: true }).success,
    ).toBe(true);
  });

  it("tidak mewajibkan nama untuk kop sekali pakai, tetapi menolak status default", () => {
    expect(
      letterheadUploadSchema.safeParse({ name: "", scope: "DOCUMENT_ONLY", makeDefault: false })
        .success,
    ).toBe(true);
    expect(
      letterheadUploadSchema.safeParse({ name: "", scope: "DOCUMENT_ONLY", makeDefault: true })
        .success,
    ).toBe(false);
  });
});

describe("toLetterheadView", () => {
  const record: LetterheadRecordForView = {
    id: "kop-1",
    name: "Kop Utama",
    scope: "LIBRARY",
    mimeType: "image/png",
    widthPx: 2480,
    heightPx: 300,
    fileSizeBytes: 12345,
    widthMm: new Decimal("170.00"),
    alignment: "CENTER",
    marginTopMm: new Decimal("10.50"),
    gapBottomMm: new Decimal("8.00"),
    isActive: true,
    isDefault: true,
    _count: { basts: 3 },
  };

  it("mengubah Decimal menjadi string dan membawa jumlah pemakaian", () => {
    expect(toLetterheadView(record)).toMatchObject({
      widthMm: "170",
      marginTopMm: "10.5",
      gapBottomMm: "8",
      usageCount: 3,
    });
  });

  it("memberi usageCount null bila tidak dimuat", () => {
    expect(toLetterheadView({ ...record, _count: undefined }).usageCount).toBeNull();
  });
});