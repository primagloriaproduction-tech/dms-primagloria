import type { PoDraftInput } from "@/features/purchase-order/schemas/po-draft.schema";
import { prisma } from "@/server/db";

export const baseItem = {
  name: "Laptop",
  description: "",
  quantity: "2",
  unit: "unit",
  unitPrice: "1000000",
  discountType: "PERCENT",
  discountValue: "10",
  taxRate: "11",
} as const;

export function makeInput(overrides: Partial<PoDraftInput> = {}): PoDraftInput {
  return {
    type: "GOODS",
    numberingMethod: "AUTO",
    documentNumber: "",
    documentDate: "2026-11-26",
    reference: "",
    deliveryDate: "",
    terms: "Pembayaran 30 hari.",
    notes: "",
    party: {
      source: "NEW",
      name: "PT Vendor Satu",
      address: "Jl. Vendor 1",
      phone: "",
      email: "",
      taxNumber: "",
      contactName: "",
      saveToMaster: false,
    },
    items: [{ ...baseItem }],
    ...overrides,
  };
}

export function seedParty(options: {
  name?: string;
  isActive?: boolean;
  roles: ("VENDOR" | "CUSTOMER")[];
}) {
  return prisma.party.create({
    data: {
      name: options.name ?? "PT Master",
      address: "Jl. Master 1",
      isActive: options.isActive ?? true,
      roles: { create: options.roles.map((role) => ({ role })) },
    },
  });
}

export function seedCompany(address = "Jl. Contoh No. 1, Semarang") {
  return prisma.companyProfile.create({
    data: { id: "singleton", companyName: "PT Prima Gloria", address },
  });
}

export function seedNumbering(documentType: "PURCHASE_ORDER" | "BAST" = "PURCHASE_ORDER") {
  return prisma.numberingConfig.create({
    data: {
      documentType,
      prefix: documentType === "PURCHASE_ORDER" ? "PO" : "BAST",
      formatTemplate: "{PREFIX}/PG/{YYYY}/{SEQ}",
      padding: 4,
      resetPolicy: "YEARLY",
    },
  });
}