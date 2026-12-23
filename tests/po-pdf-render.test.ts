import Decimal from "decimal.js";
import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import { buildPoPdfData, type PoRecordForPdf } from "@/features/purchase-order/pdf/po-pdf.data";
import { PoDocument } from "@/features/purchase-order/pdf/po-pdf-document";

const d = (value: string) => new Decimal(value);

const company: CompanySnapshot = {
  companyName: "PT Prima Gloria",
  legalName: "PT Prima Gloria Indonesia",
  address: "Jl. Contoh No. 1, Semarang",
  phone: "024-123456",
  email: "info@primagloria.test",
  website: "https://primagloria.test",
  taxNumber: "01.234.567.8-901.000",
  logoStorageKey: null,
  logoMimeType: null,
};

const item: PoRecordForPdf["items"][number] = {
  name: "Laptop",
  description: "Core i7, RAM 16 GB, SSD 512 GB",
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

function makeRecord(itemCount: number): PoRecordForPdf {
  return {
    type: "GOODS",
    documentNumber: "PO/PG/2026/0001",
    documentDate: new Date("2026-11-26T00:00:00Z"),
    reference: "REF-001",
    deliveryDate: new Date("2026-12-05T00:00:00Z"),
    terms: "Pembayaran 30 hari setelah barang diterima.",
    notes: "Mohon dikirim pagi hari.",
    partySnapshot: {
      name: "PT Vendor",
      address: "Jl. Vendor 9",
      phone: "031-999",
      email: "v@vendor.test",
      taxNumber: null,
      contactName: "Budi",
    },
    subtotal: d("2000000").mul(itemCount),
    totalDiscount: d("200000").mul(itemCount),
    totalTax: d("198000").mul(itemCount),
    grandTotal: d("1998000").mul(itemCount),
    items: Array.from({ length: itemCount }, () => item),
  };
}

// PNG 1x1 piksel yang valid
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

const isPdf = (buffer: Buffer) => buffer.subarray(0, 5).toString() === "%PDF-";

describe("PoDocument", () => {
  it("merender PDF draft tanpa logo", async () => {
    const data = buildPoPdfData(makeRecord(2), company, { isDraft: true });
    const buffer = await renderToBuffer(PoDocument({ data, logo: null }));

    expect(isPdf(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
  }, 30_000);

  it("merender PDF dengan logo dan banyak item (beberapa halaman)", async () => {
    const data = buildPoPdfData(makeRecord(60), company, { isDraft: false });
    const buffer = await renderToBuffer(
      PoDocument({ data, logo: { data: TINY_PNG, format: "png" } }),
    );

    expect(isPdf(buffer)).toBe(true);
    expect(buffer.length).toBeGreaterThan(1000);
  }, 30_000);
});