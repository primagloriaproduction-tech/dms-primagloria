import { describe, expect, it } from "vitest";
import {
  CalculationError,
  calculatePo,
  tryCalculatePo,
  type CalcItemInput,
} from "@/features/purchase-order/calculation/calculate-po";

const item = (overrides: Partial<CalcItemInput> = {}): CalcItemInput => ({
  quantity: "1",
  unitPrice: "100",
  discountType: "PERCENT",
  discountValue: "0",
  taxRate: "0",
  ...overrides,
});

describe("calculatePo: aturan hitung", () => {
  it("contoh dari rancangan: diskon 10% lalu pajak 11% dari nilai setelah diskon", () => {
    const result = calculatePo([
      item({ quantity: "2", unitPrice: "1000000", discountValue: "10", taxRate: "11" }),
    ]);

    expect(result.items[0]).toEqual({
      lineSubtotal: "2000000.00",
      lineDiscount: "200000.00",
      lineTax: "198000.00",
      lineTotal: "1998000.00",
    });
    expect(result).toMatchObject({
      subtotal: "2000000.00",
      totalDiscount: "200000.00",
      totalTax: "198000.00",
      grandTotal: "1998000.00",
    });
  });

  it("diskon nominal", () => {
    const [line] = calculatePo([
      item({
        quantity: "3",
        unitPrice: "150000",
        discountType: "AMOUNT",
        discountValue: "50000",
        taxRate: "11",
      }),
    ]).items;

    expect(line).toEqual({
      lineSubtotal: "450000.00",
      lineDiscount: "50000.00",
      lineTax: "44000.00",
      lineTotal: "444000.00",
    });
  });

  it("menjumlahkan beberapa baris", () => {
    const result = calculatePo([
      item({ quantity: "1", unitPrice: "100" }),
      item({ quantity: "2", unitPrice: "50", discountValue: "50", taxRate: "10" }),
    ]);

    expect(result).toMatchObject({
      subtotal: "200.00",
      totalDiscount: "50.00",
      totalTax: "5.00",
      grandTotal: "155.00",
    });
  });

  it("diskon 100% menghasilkan total nol tanpa pajak", () => {
    const [line] = calculatePo([item({ discountValue: "100", taxRate: "11" })]).items;
    expect(line).toMatchObject({ lineDiscount: "100.00", lineTax: "0.00", lineTotal: "0.00" });
  });

  it("dokumen tanpa baris menghasilkan nol", () => {
    expect(calculatePo([])).toEqual({
      items: [],
      subtotal: "0.00",
      totalDiscount: "0.00",
      totalTax: "0.00",
      grandTotal: "0.00",
    });
  });
});

describe("calculatePo: pembulatan HALF_UP per baris", () => {
  it("membulatkan .5 ke atas tanpa galat floating point", () => {
    // 1.5 x 333.33 = 499.995 persis; float biasa bisa menghasilkan 499.99
    const [line] = calculatePo([item({ quantity: "1.5", unitPrice: "333.33" })]).items;
    expect(line.lineSubtotal).toBe("500.00");
  });

  it("pajak dibulatkan per baris, lalu dijumlahkan", () => {
    // Tiap baris: pajak 0.005 -> 0.01. Dibulatkan per total akan menjadi 0.02, bukan 0.03.
    const result = calculatePo([
      item({ unitPrice: "0.05", taxRate: "10" }),
      item({ unitPrice: "0.05", taxRate: "10" }),
      item({ unitPrice: "0.05", taxRate: "10" }),
    ]);

    expect(result.items.map((line) => line.lineTax)).toEqual(["0.01", "0.01", "0.01"]);
    expect(result.totalTax).toBe("0.03");
    expect(result.grandTotal).toBe("0.18");
  });
});

describe("calculatePo: input tidak valid", () => {
  it.each([
    ["kuantitas nol", { quantity: "0" }],
    ["kuantitas kosong", { quantity: "" }],
    ["kuantitas bukan angka", { quantity: "abc" }],
    ["harga negatif", { unitPrice: "-1" }],
    ["harga memakai koma", { unitPrice: "1,5" }],
    ["notasi ilmiah", { unitPrice: "1e5" }],
    ["diskon persen lebih dari 100", { discountValue: "101" }],
    ["diskon nominal melebihi nilai baris", { discountType: "AMOUNT", discountValue: "100.01" }],
    ["tarif pajak lebih dari 100", { taxRate: "100.01" }],
  ] as const)("menolak %s", (_label, overrides) => {
    expect(() => calculatePo([item(overrides)])).toThrow(CalculationError);
  });

  it("menyebut nomor baris yang bermasalah", () => {
    expect(() => calculatePo([item(), item({ quantity: "0" })])).toThrow(/Baris 2/);
  });

  it("menolak nilai dokumen yang melebihi batas kolom database", () => {
    expect(() =>
      calculatePo([item({ unitPrice: "9999999999999999.99", taxRate: "100" })]),
    ).toThrow(/terlalu besar/i);
  });
});

describe("tryCalculatePo", () => {
  it("mengembalikan hasil untuk input valid", () => {
    const outcome = tryCalculatePo([item()]);
    expect(outcome.ok).toBe(true);
  });

  it("mengembalikan pesan, bukan melempar, untuk input tidak valid", () => {
    const outcome = tryCalculatePo([item({ quantity: "" })]);
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) expect(outcome.message).toMatch(/Baris 1/);
  });
});