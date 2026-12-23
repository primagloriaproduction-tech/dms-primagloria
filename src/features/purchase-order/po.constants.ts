export const PO_TYPES = ["GOODS", "SERVICES"] as const;
export type PoTypeValue = (typeof PO_TYPES)[number];

export const PO_TYPE_LABELS: Record<PoTypeValue, string> = {
  GOODS: "Barang",
  SERVICES: "Jasa",
};

export {
  NUMBERING_METHODS,
  NUMBERING_METHOD_LABELS,
  type NumberingMethodValue,
} from "@/features/documents/document.constants";

export const DISCOUNT_TYPES = ["PERCENT", "AMOUNT"] as const;
export type DiscountTypeValue = (typeof DISCOUNT_TYPES)[number];

export const DISCOUNT_TYPE_LABELS: Record<DiscountTypeValue, string> = {
  PERCENT: "%",
  AMOUNT: "Rp",
};

export const PO_CURRENCY = "IDR"; // keputusan P-5: hanya Rupiah
export const PO_MAX_ITEMS = 200; // batas teknis