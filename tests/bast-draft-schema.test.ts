import { describe, expect, it } from "vitest";
import { BAST_REFERENCE_FIELDS } from "@/features/bast/bast.constants";
import {
  bastDraftSchema,
  bastReferenceFieldsSchema,
} from "@/features/bast/schemas/bast-draft.schema";
import { emptyReferenceFields, goodsItem, makeBastInput, serviceItem, workItem } from "./helpers/bast-input";

const issuePaths = (input: unknown) => {
  const result = bastDraftSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};

describe("bastDraftSchema: umum", () => {
  it("menerima BAST barang yang valid", () => {
    expect(bastDraftSchema.safeParse(makeBastInput()).success).toBe(true);
  });

  it("menolak tanggal yang tidak ada di kalender", () => {
    expect(issuePaths(makeBastInput({ documentDate: "2026-02-30" }))).toContain("documentDate");
  });

  it("mewajibkan nomor pada penomoran manual", () => {
    expect(issuePaths(makeBastInput({ numberingMethod: "MANUAL", documentNumber: "" }))).toContain(
      "documentNumber",
    );
    expect(
      bastDraftSchema.safeParse(makeBastInput({ numberingMethod: "MANUAL", documentNumber: "BAST/1" }))
        .success,
    ).toBe(true);
  });

  it("menolak perusahaan di kedua sisi", () => {
    expect(
      issuePaths(makeBastInput({ receiver: { source: "COMPANY" } })),
    ).toContain("receiver");
  });

  it("memvalidasi pihak sesuai sumbernya", () => {
    expect(issuePaths(makeBastInput({ receiver: { source: "MASTER", partyId: "" } }))).toContain(
      "receiver.partyId",
    );
    expect(
      issuePaths(
        makeBastInput({
          receiver: {
            source: "NEW",
            name: "",
            address: "",
            phone: "",
            email: "",
            taxNumber: "",
            contactName: "",
            saveToMaster: false,
            role: "CUSTOMER",
          },
        }),
      ),
    ).toContain("receiver.name");
  });

  it("menolak item kosong dan lebih dari 200 item", () => {
    expect(issuePaths(makeBastInput({ items: [] }))).toContain("items");
    expect(
      issuePaths(makeBastInput({ items: Array.from({ length: 201 }, () => ({ ...goodsItem })) })),
    ).toContain("items");
  });
});

describe("bastDraftSchema: aturan per jenis", () => {
  it("BAST barang mewajibkan kuantitas positif dan satuan", () => {
    expect(issuePaths(makeBastInput({ items: [{ ...goodsItem, quantity: "" }] }))).toContain(
      "items.0.quantity",
    );
    expect(issuePaths(makeBastInput({ items: [{ ...goodsItem, quantity: "0" }] }))).toContain(
      "items.0.quantity",
    );
    expect(issuePaths(makeBastInput({ items: [{ ...goodsItem, quantity: "1,5" }] }))).toContain(
      "items.0.quantity",
    );
    expect(issuePaths(makeBastInput({ items: [{ ...goodsItem, unit: "" }] }))).toContain(
      "items.0.unit",
    );
  });

  it("BAST pekerjaan dan jasa tidak mewajibkan kuantitas atau satuan", () => {
    expect(
      bastDraftSchema.safeParse(makeBastInput({ type: "WORK", items: [{ ...workItem }] })).success,
    ).toBe(true);
    expect(
      bastDraftSchema.safeParse(makeBastInput({ type: "SERVICES", items: [{ ...serviceItem }] }))
        .success,
    ).toBe(true);
  });

  it("menolak tanggal penyelesaian pekerjaan yang tidak valid", () => {
    expect(
      issuePaths(
        makeBastInput({ type: "WORK", items: [{ ...workItem, completionDate: "2026-13-01" }] }),
      ),
    ).toContain("items.0.completionDate");
  });

  it("BAST jasa memeriksa urutan periode layanan", () => {
    const services = (periodStart: string, periodEnd: string) =>
      makeBastInput({
        type: "SERVICES",
        items: [{ ...serviceItem }],
        serviceDetails: { periodStart, periodEnd, contractInfo: "", additionalInfo: "" },
      });

    expect(issuePaths(services("2026-12-31", "2026-12-01"))).toContain("serviceDetails.periodEnd");
    expect(bastDraftSchema.safeParse(services("2026-12-01", "2026-12-01")).success).toBe(true);
    expect(bastDraftSchema.safeParse(services("2026-12-01", "")).success).toBe(true);
  });
});

describe("field referensi", () => {
  it("kunci skema sama dengan daftar konstanta", () => {
    expect(Object.keys(bastReferenceFieldsSchema.shape).sort()).toEqual(
      BAST_REFERENCE_FIELDS.map(({ key }) => key).sort(),
    );
  });

  it("menolak Billing Start Date yang tidak valid", () => {
    expect(
      issuePaths(
        makeBastInput({ referenceFields: { ...emptyReferenceFields, billingStartDate: "besok" } }),
      ),
    ).toContain("referenceFields.billingStartDate");
  });
});