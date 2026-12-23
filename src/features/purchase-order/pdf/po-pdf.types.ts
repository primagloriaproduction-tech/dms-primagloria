import type { CompanySnapshot } from "@/features/company/company-snapshot";

export type PoPdfItem = {
  no: number;
  name: string;
  description: string | null;
  quantityText: string;
  unitPriceText: string;
  discountText: string;
  discountNote: string | null; // mis. "10%" untuk diskon persen
  taxText: string;
  taxNote: string | null; // mis. "11%"
  totalText: string;
};

export type PoPdfTotalRow = { label: string; value: string; emphasized?: boolean };

/** Data siap tampil: semua angka dan tanggal sudah berupa teks. */
export type PoPdfData = {
  isDraft: boolean;
  documentNumberText: string;
  dateText: string;
  reference: string | null;
  deliveryLabel: string;
  deliveryText: string | null;
  company: CompanySnapshot;
  vendorNameText: string;
  vendorAddressText: string | null;
  vendorPhone: string | null;
  vendorEmail: string | null;
  items: PoPdfItem[];
  showDiscountColumn: boolean;
  showTaxColumn: boolean;
  totals: PoPdfTotalRow[];
  notes: string | null;
  terms: string | null;
};

export type PdfLogo = { data: Buffer; format: "png" | "jpg" };