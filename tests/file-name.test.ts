import { describe, expect, it } from "vitest";
import { toSafeFileName } from "@/lib/file-name";

describe("toSafeFileName", () => {
  it("mengganti karakter tidak aman dan menambah ekstensi", () => {
    expect(toSafeFileName("PO/PG/2026/0001")).toBe("PO-PG-2026-0001.pdf");
    expect(toSafeFileName("PO #1 (revisi)")).toBe("PO-1-revisi.pdf");
  });

  it("mempertahankan titik, garis bawah, dan strip", () => {
    expect(toSafeFileName("PO_2026.v1-final")).toBe("PO_2026.v1-final.pdf");
  });

  it("memakai nama cadangan bila hasilnya kosong", () => {
    expect(toSafeFileName("///")).toBe("dokumen.pdf");
  });
});