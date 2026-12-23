import type { PartySnapshot } from "@/features/parties/party-snapshot";
import type { DiscountTypeValue, NumberingMethodValue, PoTypeValue } from "./po.constants";
import type { DocumentStatusValue } from "@/features/documents/document.constants";
import type { CompanySnapshot } from "@/features/company/company-snapshot";

/** Kolom header PO yang ditulis service. Nilai uang berupa string desimal. */
export type PoHeaderData = {
  type: PoTypeValue;
  numberingMethod: NumberingMethodValue;
  documentNumber: string | null;
  documentDate: Date;
  reference: string | null;
  deliveryDate: Date | null;
  currency: string;
  terms: string | null;
  notes: string | null;
  partyId: string | null;
  partySnapshot: PartySnapshot;
  partyName: string;
  subtotal: string;
  totalDiscount: string;
  totalTax: string;
  grandTotal: string;
};

export type PoItemRow = {
  lineNo: number;
  name: string;
  description: string | null;
  quantity: string;
  unit: string;
  unitPrice: string;
  discountType: DiscountTypeValue;
  discountValue: string;
  taxRate: string;
  lineSubtotal: string;
  lineDiscount: string;
  lineTax: string;
  lineTotal: string;
};

export type PoListItem = {
  id: string;
  type: PoTypeValue;
  status: DocumentStatusValue;
  documentNumber: string | null;
  documentDate: Date;
  partyName: string;
  grandTotal: { toFixed(decimalPlaces?: number): string };
};

/** Data yang dibekukan saat penerbitan dimulai. */
export type PoIssueData = {
  documentNumber: string;
  companySnapshot: CompanySnapshot;
  partySnapshot: PartySnapshot;
  partyName: string;
  subtotal: string;
  totalDiscount: string;
  totalTax: string;
  grandTotal: string;
  issuingStartedAt: Date;
};