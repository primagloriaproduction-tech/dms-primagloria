import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import { BastPdfDocument } from "./bast-pdf-document";
import { buildBastPdfData, type BastRecordForPdf } from "./bast-pdf.data";

const company = {
  companyName: "Perusahaan Uji",
  legalName: null,
  address: "Jakarta",
  phone: null,
  email: null,
  website: null,
  taxNumber: null,
  logoStorageKey: null,
  logoMimeType: null,
} as CompanySnapshot;

const party = {
  name: "Pelanggan Uji",
  address: null,
  phone: null,
  email: null,
  taxNumber: null,
  contactName: null,
};

const record: BastRecordForPdf = {
  type: "SERVICES",
  documentNumber: null,
  documentDate: new Date("2026-12-24T00:00:00Z"),
  location: "Jakarta",
  statement: "Layanan **sudah aktif**.",
  notes: null,
  companySide: "HANDOVER",
  handoverSnapshot: party,
  handoverSignerName: "Penyedia",
  handoverSignerTitle: null,
  receiverSnapshot: party,
  receiverSignerName: "Pelanggan",
  receiverSignerTitle: "Customer",
  typeDetails: null,
  referenceFields: { billingStartDate: "2027-01-01" },
  items: [
    { name: "Internet", description: null, quantity: null, unit: null, notes: null, attributes: null },
  ],
};

describe("PDF BAST", () => {
  it("menyusun data BAST jasa sesuai keputusan tata letak", () => {
    const data = buildBastPdfData(record, company, { isDraft: true });

    expect(data.parties).toEqual([]);
    expect(data.table.columns).toHaveLength(7);
    expect(data.signatures.map((s) => s.heading)).toEqual(["Customer", "Yang Menyerahkan"]);
    expect(data.sections.flatMap((s) => s.fields)).toContainEqual({
      label: "Tanggal Mulai Penagihan",
      value: "01/01/2027",
    });
  });

  it.each(["GOODS", "WORK", "SERVICES"] as const)("merender PDF %s", async (type) => {
    const data = buildBastPdfData({ ...record, type }, company, { isDraft: true });
    const buffer = await renderToBuffer(BastPdfDocument({ data, letterhead: null }));

    expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
  });
});