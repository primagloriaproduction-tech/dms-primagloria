import { describe, expect, it } from "vitest";
import {
  formatDocumentNumber,
  getPeriodKey,
  previewDocumentNumber,
  validateTemplate,
} from "@/features/numbering/document-number";
import { numberingConfigSchema } from "@/features/numbering/schemas/numbering.schema";

describe("formatDocumentNumber", () => {
  it("memformat contoh dari PRD", () => {
    const format = { template: "{PREFIX}/PG/{YYYY}/{SEQ}", prefix: "PO", padding: 4 };
    expect(formatDocumentNumber(format, { year: 2026, month: 11, sequence: 1 })).toBe(
      "PO/PG/2026/0001",
    );
  });

  it("mengisi YY dan MM dua digit", () => {
    const format = { template: "{PREFIX}-{YY}{MM}-{SEQ}", prefix: "BAST", padding: 3 };
    expect(formatDocumentNumber(format, { year: 2026, month: 3, sequence: 7 })).toBe(
      "BAST-2603-007",
    );
  });

  it("tidak memotong urutan yang lebih panjang dari padding", () => {
    const format = { template: "{SEQ}", prefix: "X", padding: 4 };
    expect(formatDocumentNumber(format, { year: 2026, month: 1, sequence: 12345 })).toBe("12345");
  });
});

describe("validateTemplate", () => {
  it("menerima format valid", () => {
    expect(validateTemplate("{PREFIX}/PG/{YYYY}/{SEQ}", "YEARLY")).toBeNull();
    expect(validateTemplate("{PREFIX}-{SEQ}", "NEVER")).toBeNull();
    expect(validateTemplate("{PREFIX}/{YY}/{MM}/{SEQ}", "MONTHLY")).toBeNull();
  });

  it("menolak format tanpa atau dengan lebih dari satu {SEQ}", () => {
    expect(validateTemplate("{PREFIX}/{YYYY}", "YEARLY")).not.toBeNull();
    expect(validateTemplate("{SEQ}-{SEQ}", "NEVER")).not.toBeNull();
  });

  it("menolak placeholder tidak dikenal dan karakter terlarang", () => {
    expect(validateTemplate("{FOO}/{SEQ}", "NEVER")).toMatch(/FOO/);
    expect(validateTemplate("PO #{SEQ}", "NEVER")).not.toBeNull();
    expect(validateTemplate("PO{{SEQ}", "NEVER")).not.toBeNull();
  });

  it("mewajibkan tahun untuk reset tahunan, tahun dan bulan untuk reset bulanan", () => {
    expect(validateTemplate("{PREFIX}-{SEQ}", "YEARLY")).not.toBeNull();
    expect(validateTemplate("{PREFIX}/{YYYY}/{SEQ}", "MONTHLY")).not.toBeNull();
    expect(validateTemplate("{PREFIX}/{MM}/{SEQ}", "MONTHLY")).not.toBeNull();
  });
});

describe("getPeriodKey", () => {
  it("menghasilkan kunci sesuai kebijakan", () => {
    expect(getPeriodKey("YEARLY", { year: 2026, month: 3 })).toBe("2026");
    expect(getPeriodKey("MONTHLY", { year: 2026, month: 3 })).toBe("2026-03");
    expect(getPeriodKey("NEVER", { year: 2026, month: 3 })).toBe("ALL");
  });
});

describe("previewDocumentNumber", () => {
  const base = { template: "{PREFIX}/{YYYY}/{SEQ}", prefix: "PO", padding: 4, resetPolicy: "YEARLY" } as const;
  const sample = { year: 2026, month: 11 };

  it("menghasilkan contoh untuk input valid", () => {
    expect(previewDocumentNumber(base, sample)).toBe("PO/2026/0001");
  });

  it("mengembalikan null untuk format atau padding tidak valid", () => {
    expect(previewDocumentNumber({ ...base, template: "{PREFIX}" }, sample)).toBeNull();
    expect(previewDocumentNumber({ ...base, padding: Number.NaN }, sample)).toBeNull();
  });
});

describe("numberingConfigSchema", () => {
  const valid = {
    prefix: "PO",
    formatTemplate: "{PREFIX}/PG/{YYYY}/{SEQ}",
    padding: 4,
    resetPolicy: "YEARLY",
  };

  it("menerima konfigurasi valid", () => {
    expect(numberingConfigSchema.safeParse(valid).success).toBe(true);
  });

  it("menolak padding di luar rentang atau bukan angka", () => {
    expect(numberingConfigSchema.safeParse({ ...valid, padding: 0 }).success).toBe(false);
    expect(numberingConfigSchema.safeParse({ ...valid, padding: 9 }).success).toBe(false);
    expect(numberingConfigSchema.safeParse({ ...valid, padding: Number.NaN }).success).toBe(false);
  });

  it("menolak prefix tidak valid", () => {
    expect(numberingConfigSchema.safeParse({ ...valid, prefix: "P O" }).success).toBe(false);
    expect(numberingConfigSchema.safeParse({ ...valid, prefix: "" }).success).toBe(false);
  });

  it("menolak kombinasi format dan kebijakan reset yang bentrok", () => {
    const result = numberingConfigSchema.safeParse({ ...valid, formatTemplate: "{PREFIX}-{SEQ}" });
    expect(result.success).toBe(false);
  });
});