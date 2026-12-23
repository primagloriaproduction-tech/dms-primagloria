import type { CompanySnapshot } from "@/features/company/company-snapshot";
import { parsePartySnapshot } from "@/features/parties/party-snapshot";
import { formatLongDate } from "@/lib/format-date";
import { formatIdr, formatQuantity } from "@/lib/format-number";
import type { DiscountTypeValue, PoTypeValue } from "../po.constants";
import { PO_PDF_LABELS as L } from "./po-pdf.labels";
import type { PoPdfData, PoPdfItem, PoPdfTotalRow } from "./po-pdf.types";

type DecimalLike = { toFixed(decimalPlaces?: number): string };

/** Bentuk minimal record PO yang dibutuhkan; record Prisma memenuhinya. */
export type PoRecordForPdf = {
  type: PoTypeValue;
  documentNumber: string | null;
  documentDate: Date;
  reference: string | null;
  deliveryDate: Date | null;
  terms: string | null;
  notes: string | null;
  partySnapshot: unknown;
  subtotal: DecimalLike;
  totalDiscount: DecimalLike;
  totalTax: DecimalLike;
  grandTotal: DecimalLike;
  items: {
    name: string;
    description: string | null;
    quantity: DecimalLike;
    unit: string;
    unitPrice: DecimalLike;
    discountType: DiscountTypeValue;
    discountValue: DecimalLike;
    taxRate: DecimalLike;
    lineDiscount: DecimalLike;
    lineTax: DecimalLike;
    lineTotal: DecimalLike;
  }[];
};

const isZero = (value: DecimalLike) => value.toFixed(2) === "0.00";
const money = (value: DecimalLike) => formatIdr(value.toFixed(2));
const percent = (value: DecimalLike) => `${formatQuantity(value.toFixed(3))}%`;

export function logoFormatFromMime(mimeType: string): "png" | "jpg" | null {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/jpeg") return "jpg";
  return null;
}

function buildItems(items: PoRecordForPdf["items"]): PoPdfItem[] {
  return items.map((item, index) => ({
    no: index + 1,
    name: item.name,
    description: item.description,
    quantityText: `${formatQuantity(item.quantity.toFixed(3))} ${item.unit}`,
    unitPriceText: money(item.unitPrice),
    discountText: money(item.lineDiscount),
    discountNote:
      item.discountType === "PERCENT" && !isZero(item.discountValue)
        ? percent(item.discountValue)
        : null,
    taxText: money(item.lineTax),
    taxNote: isZero(item.taxRate) ? null : percent(item.taxRate),
    totalText: money(item.lineTotal),
  }));
}

function buildTotals(po: PoRecordForPdf): PoPdfTotalRow[] {
  const hasDiscount = !isZero(po.totalDiscount);
  const hasTax = !isZero(po.totalTax);
  const rows: PoPdfTotalRow[] = [];

  // Tanpa diskon dan pajak, Sub Total sama dengan Total, jadi tidak ditampilkan dua kali.
  if (hasDiscount || hasTax) rows.push({ label: L.subTotal, value: money(po.subtotal) });
  if (hasDiscount) rows.push({ label: L.discount, value: money(po.totalDiscount) });
  if (hasTax) rows.push({ label: L.tax, value: money(po.totalTax) });
  rows.push({ label: L.total, value: money(po.grandTotal), emphasized: true });

  return rows;
}

export function buildPoPdfData(
  po: PoRecordForPdf,
  company: CompanySnapshot,
  options: { isDraft: boolean },
): PoPdfData {
  const vendor = parsePartySnapshot(po.partySnapshot);

  const vendorNameLines = [
    vendor.name,
    vendor.contactName ? `${L.contactPrefix}: ${vendor.contactName}` : null,
    vendor.taxNumber ? `${L.taxNumberPrefix}: ${vendor.taxNumber}` : null,
  ].filter((line): line is string => line !== null);

  return {
    isDraft: options.isDraft,
    documentNumberText: po.documentNumber ?? L.draftNumber,
    dateText: formatLongDate(po.documentDate),
    reference: po.reference,
    deliveryLabel: po.type === "SERVICES" ? L.deliveryServices : L.deliveryGoods,
    deliveryText: po.deliveryDate ? formatLongDate(po.deliveryDate) : null,
    company,
    vendorNameText: vendorNameLines.join("\n"),
    vendorAddressText: vendor.address,
    vendorPhone: vendor.phone,
    vendorEmail: vendor.email,
    items: buildItems(po.items),
    // Kolom Diskon dan Pajak hanya tampil bila ada baris yang bernilai tidak nol (keputusan S-5).
    showDiscountColumn: po.items.some((item) => !isZero(item.lineDiscount)),
    showTaxColumn: po.items.some((item) => !isZero(item.lineTax)),
    totals: buildTotals(po),
    notes: po.notes,
    terms: po.terms,
  };
}