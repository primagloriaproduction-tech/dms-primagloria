import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import {
  buildPoPdfData,
  logoFormatFromMime,
  type PoRecordForPdf,
} from "@/features/purchase-order/pdf/po-pdf.data";

const company: CompanySnapshot = {
  companyName: "PT Prima Gloria",
  legalName: null,
  address: "Jl. Contoh No. 1",
  phone: "021-123456",
  email: "info@primagloria.test",
  website: null,
  taxNumber: null,
  logoStorageKey: null,
  logoMimeType: null,
};

const d = (value: string) => new Decimal(value);

const discountedItem: PoRecordForPdf["items"][number] = {
  name: "Laptop",
  description: "Core i7",
  quantity: d("2"),
  unit: "unit",
  unitPrice: d("1000000"),
  discountType: "PERCENT",
  discountValue: d("10"),
  taxRate: d("11"),
  lineDiscount: d("200000"),
  lineTax: d("198000"),
  lineTotal: d("1998000"),
};

const plainItem: PoRecordForPdf["items"][number] = {
  name: "Kabel",
  description: null,
  quantity: d("2.500"),
  unit: "meter",
  unitPrice: d("5000"),
  discountType: "PERCENT",
  discountValue: d("0"),
  taxRate: d("0"),
  lineDiscount: d("0"),
  lineTax: d("0"),
  lineTotal: d("12500"),
};

const baseRecord: PoRecordForPdf = {
  type: "GOODS",
  documentNumber: "PO/PG/2026/0001",
  documentDate: new Date("2026-11-26T00:00:00Z"),
  reference: null,
  deliveryDate: null,
  terms: "Pembayaran 30 hari",
  notes: null,
  partySnapshot: {
    name: "PT Vendor",
    address: "Jl. Vendor 9",
    phone: "031-999",
    email: "v@vendor.test",
    taxNumber: "01.234.567.8-901.000",
    contactName: "Budi",
  },
  subtotal: d("2000000"),
  totalDiscount: d("200000"),
  totalTax: d("198000"),
  grandTotal: d("1998000"),
  items: [discountedItem],
};

describe("buildPoPdfData", () => {
  it("memformat item, tanggal, dan total", () => {
    const data = buildPoPdfData(baseRecord, company, { isDraft: false });

    expect(data.documentNumberText).toBe("PO/PG/2026/0001");
    expect(data.dateText).toBe("26 November 2026");
    expect(data.items[0]).toEqual({
      no: 1,
      name: "Laptop",
      description: "Core i7",
      quantityText: "2 unit",
      unitPriceText: "Rp 1.000.000",
      discountText: "Rp 200.000",
      discountNote: "10%",
      taxText: "Rp 198.000",
      taxNote: "11%",
      totalText: "Rp 1.998.000",
    });
    expect(data.totals).toEqual([
      { label: "Sub Total", value: "Rp 2.000.000" },
      { label: "Diskon", value: "Rp 200.000" },
      { label: "Pajak", value: "Rp 198.000" },
      { label: "Total", value: "Rp 1.998.000", emphasized: true },
    ]);
  });

  it("menampilkan kolom diskon dan pajak bila ada nilainya", () => {
    const data = buildPoPdfData(baseRecord, company, { isDraft: false });
    expect(data.showDiscountColumn).toBe(true);
    expect(data.showTaxColumn).toBe(true);
  });

  it("menyembunyikan kolom dan baris ringkasan bila diskon dan pajak nol semua", () => {
    const data = buildPoPdfData(
      {
        ...baseRecord,
        items: [plainItem],
        subtotal: d("12500"),
        totalDiscount: d("0"),
        totalTax: d("0"),
        grandTotal: d("12500"),
      },
      company,
      { isDraft: false },
    );

    expect(data.showDiscountColumn).toBe(false);
    expect(data.showTaxColumn).toBe(false);
    expect(data.totals).toEqual([{ label: "Total", value: "Rp 12.500", emphasized: true }]);
    expect(data.items[0].quantityText).toBe("2,5 meter");
    expect(data.items[0].discountNote).toBeNull();
    expect(data.items[0].taxNote).toBeNull();
  });

  it("menampilkan kolom pajak saja bila hanya pajak yang ada", () => {
    const taxOnly = { ...plainItem, taxRate: d("11"), lineTax: d("1375"), lineTotal: d("13875") };
    const data = buildPoPdfData(
      { ...baseRecord, items: [plainItem, taxOnly], totalDiscount: d("0"), totalTax: d("1375") },
      company,
      { isDraft: false },
    );

    expect(data.showDiscountColumn).toBe(false);
    expect(data.showTaxColumn).toBe(true);
    expect(data.totals.map((row) => row.label)).toEqual(["Sub Total", "Pajak", "Total"]);
  });

  it("memakai teks draft bila belum bernomor", () => {
    const data = buildPoPdfData({ ...baseRecord, documentNumber: null }, company, { isDraft: true });
    expect(data.documentNumberText).toBe("(Draft)");
    expect(data.isDraft).toBe(true);
  });

  it("mengubah label tanggal menurut jenis PO dan mengisi tanggal bila ada", () => {
    const services = buildPoPdfData(
      { ...baseRecord, type: "SERVICES", deliveryDate: new Date("2026-12-01T00:00:00Z") },
      company,
      { isDraft: false },
    );

    expect(services.deliveryLabel).toBe("Tanggal Pelaksanaan");
    expect(services.deliveryText).toBe("1 Desember 2026");
    expect(buildPoPdfData(baseRecord, company, { isDraft: false }).deliveryLabel).toBe(
      "Tanggal Pengiriman",
    );
  });

  it("menyusun blok vendor dari snapshot", () => {
    const data = buildPoPdfData(baseRecord, company, { isDraft: false });

    expect(data.vendorNameText).toBe("PT Vendor\nUP: Budi\nNPWP: 01.234.567.8-901.000");
    expect(data.vendorAddressText).toBe("Jl. Vendor 9");
    expect(data.vendorPhone).toBe("031-999");
    expect(data.vendorEmail).toBe("v@vendor.test");
  });
});

describe("logoFormatFromMime", () => {
  it("memetakan tipe gambar yang didukung", () => {
    expect(logoFormatFromMime("image/png")).toBe("png");
    expect(logoFormatFromMime("image/jpeg")).toBe("jpg");
    expect(logoFormatFromMime("image/gif")).toBeNull();
  });
});