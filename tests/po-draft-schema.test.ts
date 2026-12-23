import { describe, expect, it } from "vitest";
import { poDraftSchema, type PoDraftInput } from "@/features/purchase-order/schemas/po-draft.schema";

const item = {
  name: "Laptop",
  description: "",
  quantity: "2",
  unit: "unit",
  unitPrice: "1000000",
  discountType: "PERCENT",
  discountValue: "10",
  taxRate: "11",
} as const;

function makeInput(overrides: Partial<PoDraftInput> = {}): PoDraftInput {
  return {
    type: "GOODS",
    numberingMethod: "AUTO",
    documentNumber: "",
    documentDate: "2026-11-26",
    reference: "",
    deliveryDate: "",
    terms: "",
    notes: "",
    party: { source: "MASTER", partyId: "abc" },
    items: [{ ...item }],
    ...overrides,
  };
}

const issuePaths = (input: unknown) => {
  const result = poDraftSchema.safeParse(input);
  return result.success ? [] : result.error.issues.map((issue) => issue.path.join("."));
};

describe("poDraftSchema", () => {
  it("menerima input valid", () => {
    expect(poDraftSchema.safeParse(makeInput()).success).toBe(true);
  });

  it("menolak tanggal yang tidak ada di kalender", () => {
    expect(issuePaths(makeInput({ documentDate: "2026-02-30" }))).toContain("documentDate");
  });

  it("mewajibkan nomor pada penomoran manual, tidak pada otomatis", () => {
    expect(issuePaths(makeInput({ numberingMethod: "MANUAL", documentNumber: "" }))).toContain(
      "documentNumber",
    );
    expect(
      poDraftSchema.safeParse(makeInput({ numberingMethod: "MANUAL", documentNumber: "PO/1" }))
        .success,
    ).toBe(true);
  });

  it("menolak karakter terlarang pada nomor", () => {
    expect(issuePaths(makeInput({ numberingMethod: "MANUAL", documentNumber: "PO #1" }))).toContain(
      "documentNumber",
    );
  });

  it("memvalidasi vendor sesuai sumbernya", () => {
    expect(issuePaths(makeInput({ party: { source: "MASTER", partyId: "" } }))).toContain(
      "party.partyId",
    );
    expect(
      issuePaths(
        makeInput({
          party: {
            source: "NEW",
            name: "",
            address: "",
            phone: "",
            email: "",
            taxNumber: "",
            contactName: "",
            saveToMaster: false,
          },
        }),
      ),
    ).toContain("party.name");
  });

  it("menolak item kosong dan lebih dari 200 item", () => {
    expect(issuePaths(makeInput({ items: [] }))).toContain("items");
    expect(issuePaths(makeInput({ items: Array.from({ length: 201 }, () => ({ ...item })) }))).toContain(
      "items",
    );
  });

  it("menolak angka berkoma dan terlalu banyak desimal", () => {
    expect(issuePaths(makeInput({ items: [{ ...item, quantity: "1,5" }] }))).toContain(
      "items.0.quantity",
    );
    expect(issuePaths(makeInput({ items: [{ ...item, unitPrice: "100.555" }] }))).toContain(
      "items.0.unitPrice",
    );
  });
});