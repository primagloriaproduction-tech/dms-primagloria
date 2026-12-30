import { describe, expect, it } from "vitest";
import { describeBastParties, newestFirst, toStatusCounts } from "./dashboard.utils";

describe("dashboard", () => {
  it("mengisi 0 untuk status yang belum ada", () => {
    expect(toStatusCounts([{ status: "ISSUED", _count: { _all: 3 } }])).toEqual({
      DRAFT: 0,
      ISSUING: 0,
      ISSUED: 3,
      CANCELLED: 0,
    });
  });

  it("menampilkan lawan transaksi BAST", () => {
    const names = { handoverName: "A", receiverName: "B" };

    expect(describeBastParties({ companySide: "HANDOVER", ...names })).toBe("B");
    expect(describeBastParties({ companySide: "RECEIVER", ...names })).toBe("A");
    expect(describeBastParties({ companySide: "NONE", ...names })).toBe("A → B");
  });

  it("mengurutkan dari yang terbaru dan membatasi jumlah", () => {
    const items = [1, 3, 2].map((day) => ({ createdAt: new Date(2026, 0, day) }));

    expect(newestFirst(items, 2).map((i) => i.createdAt.getDate())).toEqual([3, 2]);
  });
});