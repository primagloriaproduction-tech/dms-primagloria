import { describe, expect, it } from "vitest";
import { resolveDraftDocumentNumber } from "@/features/documents/draft-number";
import { ValidationError } from "@/server/errors";

describe("resolveDraftDocumentNumber", () => {
  it("draft baru: nomor manual dipakai, otomatis kosong", () => {
    expect(resolveDraftDocumentNumber(null, { numberingMethod: "MANUAL", documentNumber: "A/1" })).toBe("A/1");
    expect(resolveDraftDocumentNumber(null, { numberingMethod: "AUTO", documentNumber: "" })).toBeNull();
  });

  it("draft otomatis mempertahankan nomor yang sudah dialokasikan", () => {
    const current = { numberingMethod: "AUTO", documentNumber: "PO/1" } as const;
    expect(resolveDraftDocumentNumber(current, { numberingMethod: "AUTO", documentNumber: "" })).toBe("PO/1");
  });

  it("draft otomatis bernomor tidak boleh berpindah ke manual", () => {
    const current = { numberingMethod: "AUTO", documentNumber: "PO/1" } as const;
    expect(() =>
      resolveDraftDocumentNumber(current, { numberingMethod: "MANUAL", documentNumber: "X/1" }),
    ).toThrow(ValidationError);
  });

  it("draft otomatis belum bernomor boleh berpindah ke manual", () => {
    const current = { numberingMethod: "AUTO", documentNumber: null } as const;
    expect(resolveDraftDocumentNumber(current, { numberingMethod: "MANUAL", documentNumber: "X/1" })).toBe("X/1");
  });

  it("draft manual yang berpindah ke otomatis melepas nomornya", () => {
    const current = { numberingMethod: "MANUAL", documentNumber: "X/1" } as const;
    expect(resolveDraftDocumentNumber(current, { numberingMethod: "AUTO", documentNumber: "" })).toBeNull();
  });
});