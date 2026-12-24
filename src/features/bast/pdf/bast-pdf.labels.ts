import type { BastTypeValue } from "../bast.constants";

export const BAST_PDF_TITLES: Record<BastTypeValue, string> = {
  GOODS: "BERITA ACARA SERAH TERIMA BARANG",
  WORK: "BERITA ACARA SERAH TERIMA PEKERJAAN",
  SERVICES: "BERITA ACARA SERAH TERIMA / AKTIVASI",
};

export const BAST_TABLE_TITLES: Record<BastTypeValue, string> = {
  GOODS: "Daftar Barang",
  WORK: "Daftar Pekerjaan",
  SERVICES: "SERVICE INFORMATION",
};

export const BAST_PDF_LABELS = {
  draftNumber: "(DRAFT)",
  number: "Nomor",
  date: "Tanggal",
  location: "Lokasi",
  handover: "Yang Menyerahkan",
  receiver: "Yang Menerima",
  contact: "Kontak",
  taxNumber: "NPWP",
  phone: "Telp",
  reference: "Informasi Referensi",
  billing: "BILLING INFORMATION",
  customerName: "Customer Name",
  servicePeriod: "Service Period",
  contractInfo: "Contract Information",
  additionalInfo: "Additional Information",
  notes: "Catatan",
  draftWatermark: "DRAFT",
  page: (current: number, total: number) => `Halaman ${current} dari ${total}`,
} as const;