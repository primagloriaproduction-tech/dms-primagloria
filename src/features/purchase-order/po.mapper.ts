import { parsePartySnapshot } from "@/features/parties/party-snapshot";
import { formatDateOnly } from "@/lib/date-only";
import type { DiscountTypeValue, NumberingMethodValue, PoTypeValue } from "./po.constants";
import type { PoDraftInput, PoItemInput } from "./schemas/po-draft.schema";

type DecimalLike = { toFixed(decimalPlaces?: number): string };

/** Bentuk minimal record PO yang dibutuhkan; record Prisma memenuhinya. */
export type PoRecordForForm = {
  type: PoTypeValue;
  numberingMethod: NumberingMethodValue;
  documentNumber: string | null;
  documentDate: Date;
  reference: string | null;
  deliveryDate: Date | null;
  terms: string | null;
  notes: string | null;
  partyId: string | null;
  partySnapshot: unknown;
  version: number;
  items: {
    name: string;
    description: string | null;
    quantity: DecimalLike;
    unit: string;
    unitPrice: DecimalLike;
    discountType: DiscountTypeValue;
    discountValue: DecimalLike;
    taxRate: DecimalLike;
  }[];
};

function toPartyFormValues(po: PoRecordForForm): PoDraftInput["party"] {
  if (po.partyId) return { source: "MASTER", partyId: po.partyId };

  const snapshot = parsePartySnapshot(po.partySnapshot);
  return {
    source: "NEW",
    name: snapshot.name,
    address: snapshot.address ?? "",
    phone: snapshot.phone ?? "",
    email: snapshot.email ?? "",
    taxNumber: snapshot.taxNumber ?? "",
    contactName: snapshot.contactName ?? "",
    saveToMaster: false,
  };
}

export function toPoFormValues(po: PoRecordForForm): { values: PoDraftInput; version: number } {
  return {
    version: po.version,
    values: {
      type: po.type,
      numberingMethod: po.numberingMethod,
      // Nomor otomatis tidak diedit di form; hanya nomor manual yang menjadi isian.
      documentNumber: po.numberingMethod === "MANUAL" ? (po.documentNumber ?? "") : "",
      documentDate: formatDateOnly(po.documentDate),
      reference: po.reference ?? "",
      deliveryDate: po.deliveryDate ? formatDateOnly(po.deliveryDate) : "",
      terms: po.terms ?? "",
      notes: po.notes ?? "",
      party: toPartyFormValues(po),
      items: po.items.map((item) => ({
        name: item.name,
        description: item.description ?? "",
        quantity: item.quantity.toFixed(),
        unit: item.unit,
        unitPrice: item.unitPrice.toFixed(),
        discountType: item.discountType,
        discountValue: item.discountValue.toFixed(),
        taxRate: item.taxRate.toFixed(),
      })),
    },
  };
}

export const EMPTY_PO_ITEM: PoItemInput = {
  name: "",
  description: "",
  quantity: "1",
  unit: "",
  unitPrice: "",
  discountType: "PERCENT",
  discountValue: "0",
  taxRate: "0",
};

export function buildEmptyPoForm(today: string, defaultTerms: string): PoDraftInput {
  return {
    type: "GOODS",
    numberingMethod: "AUTO",
    documentNumber: "",
    documentDate: today,
    reference: "",
    deliveryDate: "",
    terms: defaultTerms,
    notes: "",
    party: { source: "MASTER", partyId: "" },
    items: [{ ...EMPTY_PO_ITEM }],
  };
}