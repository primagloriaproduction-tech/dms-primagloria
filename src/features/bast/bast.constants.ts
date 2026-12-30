export const BAST_TYPES = ["GOODS", "WORK", "SERVICES"] as const;
export type BastTypeValue = (typeof BAST_TYPES)[number];

export const BAST_TYPE_LABELS: Record<BastTypeValue, string> = {
  GOODS: "Barang",
  WORK: "Pekerjaan",
  SERVICES: "Jasa",
};

export const COMPANY_SIDES = ["HANDOVER", "RECEIVER", "NONE"] as const;
export type CompanySideValue = (typeof COMPANY_SIDES)[number];

export type BastSide = "handover" | "receiver";

export const BAST_MAX_ITEMS = 200; // batas teknis

/** Field referensi opsional (keputusan K-9). Satu sumber untuk skema, form, dan PDF. */
/** Field referensi tingkat dokumen (keputusan K-9). Satu sumber untuk skema, form, dan PDF. */
export const BAST_REFERENCE_FIELDS = [
  { key: "customerId", label: "ID Pelanggan" },
  { key: "contractId", label: "ID Kontrak" },
  { key: "billingStartDate", label: "Tanggal Mulai Penagihan" },
  { key: "contractPeriod", label: "Masa Kontrak" },
  { key: "currencyId", label: "Mata Uang" },
] as const;

export type BastReferenceKey = (typeof BAST_REFERENCE_FIELDS)[number]["key"];

export const STATEMENT_FORMAT_HINT = "Format pernyataan: **teks** untuk tebal, _teks_ untuk miring.";