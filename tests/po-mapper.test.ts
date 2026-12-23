import Decimal from "decimal.js";
import { describe, expect, it } from "vitest";
import { toPoFormValues, type PoRecordForForm } from "@/features/purchase-order/po.mapper";

const record: PoRecordForForm = {
  type: "GOODS",
  numberingMethod: "MANUAL",
  documentNumber: "PO/1",
  documentDate: new Date("2026-11-26T00:00:00Z"),
  reference: null,
  deliveryDate: null,
  terms: "Bayar 30 hari",
  notes: null,
  partyId: null,
  partySnapshot: {
    name: "PT A",
    address: "Jl. A",
    phone: null,
    email: null,
    taxNumber: null,
    contactName: null,
  },
  version: 3,
  items: [
    {
      name: "Laptop",
      description: null,
      quantity: new Decimal("2.500"),
      unit: "unit",
      unitPrice: new Decimal("1000000.00"),
      discountType: "PERCENT",
      discountValue: new Decimal("10.00"),
      taxRate: new Decimal("11.00"),
    },
  ],
};

describe("toPoFormValues", () => {
  it("mengubah record menjadi nilai form berupa string", () => {
    const { values, version } = toPoFormValues(record);

    expect(version).toBe(3);
    expect(values).toMatchObject({
      documentNumber: "PO/1",
      documentDate: "2026-11-26",
      deliveryDate: "",
      reference: "",
      terms: "Bayar 30 hari",
      party: { source: "NEW", name: "PT A", address: "Jl. A", phone: "", saveToMaster: false },
    });
    expect(values.items[0]).toEqual({
      name: "Laptop",
      description: "",
      quantity: "2.5",
      unit: "unit",
      unitPrice: "1000000",
      discountType: "PERCENT",
      discountValue: "10",
      taxRate: "11",
    });
  });

  it("memakai sumber MASTER bila vendor berasal dari master", () => {
    const { values } = toPoFormValues({ ...record, partyId: "party-1" });
    expect(values.party).toEqual({ source: "MASTER", partyId: "party-1" });
  });

  it("tidak menaruh nomor otomatis ke isian form", () => {
    const { values } = toPoFormValues({ ...record, numberingMethod: "AUTO", documentNumber: "PO/9" });
    expect(values.documentNumber).toBe("");
  });
});