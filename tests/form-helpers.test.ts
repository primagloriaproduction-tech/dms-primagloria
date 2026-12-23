import { describe, expect, it } from "vitest";
import { firstMessage, toMessageMap } from "@/components/forms/form-errors";
import { toCalcItems } from "@/features/purchase-order/calculation/to-calc-items";
import { buildEmptyPoForm, EMPTY_PO_ITEM } from "@/features/purchase-order/po.mapper";
import { poDraftSchema } from "@/features/purchase-order/schemas/po-draft.schema";

describe("toMessageMap", () => {
  it("meratakan error bersarang satu tingkat", () => {
    expect(
      toMessageMap({ name: { message: "Wajib", type: "x" }, phone: { message: "Salah" } }),
    ).toEqual({ name: "Wajib", phone: "Salah" });
  });

  it("memetakan pesan di level objek ke kunci root", () => {
    expect(toMessageMap({ message: "Dari server", type: "server" })).toEqual({ root: "Dari server" });
  });

  it("aman untuk nilai kosong atau bukan objek", () => {
    expect(toMessageMap(undefined)).toEqual({});
    expect(toMessageMap(null)).toEqual({});
    expect(toMessageMap("teks")).toEqual({});
  });
});

describe("firstMessage", () => {
  it("mengambil pesan pertama atau undefined", () => {
    expect(firstMessage({ a: { message: "satu" }, b: { message: "dua" } })).toBe("satu");
    expect(firstMessage({})).toBeUndefined();
  });
});

describe("toCalcItems", () => {
  it("mengisi nilai bawaan untuk field yang belum diisi", () => {
    expect(toCalcItems([{ name: "x" }])).toEqual([
      { quantity: "", unitPrice: "", discountType: "PERCENT", discountValue: "0", taxRate: "0" },
    ]);
  });

  it("menangani daftar kosong atau undefined", () => {
    expect(toCalcItems(undefined)).toEqual([]);
    expect(toCalcItems([])).toEqual([]);
  });
});

describe("buildEmptyPoForm", () => {
  it("memakai tanggal dan syarat default yang diberikan", () => {
    const form = buildEmptyPoForm("2026-11-26", "Bayar 30 hari");

    expect(form).toMatchObject({
      type: "GOODS",
      numberingMethod: "AUTO",
      documentDate: "2026-11-26",
      terms: "Bayar 30 hari",
      party: { source: "MASTER", partyId: "" },
    });
    expect(form.items).toEqual([EMPTY_PO_ITEM]);
  });

  it("belum valid sampai vendor dan item diisi", () => {
    const result = poDraftSchema.safeParse(buildEmptyPoForm("2026-11-26", ""));
    expect(result.success).toBe(false);
  });
});