import { describe, expect, it } from "vitest";
import { describeAuditDetail, describeDocumentAction } from "./audit.labels";

describe("label audit", () => {
  it("menerjemahkan aksi PO dan BAST", () => {
    expect(describeDocumentAction("po.issue.failed")).toBe("Penerbitan gagal");
    expect(describeDocumentAction("bast.cancel")).toBe("Dibatalkan");
  });

  it("hanya menampilkan metadata yang dikenal", () => {
    expect(describeAuditDetail({ reason: "Salah harga" })).toBe("Alasan: Salah harga");
    expect(describeAuditDetail({ storageKey: "rahasia" })).toBeNull();
  });
});