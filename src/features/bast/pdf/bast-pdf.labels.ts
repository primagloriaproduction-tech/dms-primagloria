import type { BastTypeValue } from "../bast.constants";

export const BAST_PDF_TITLES: Record<BastTypeValue, string> = {
  GOODS: "BERITA ACARA SERAH TERIMA BARANG",
  WORK: "BERITA ACARA SERAH TERIMA PEKERJAAN",
  SERVICES: "BERITA ACARA SERAH TERIMA / AKTIVASI",
};

export const BAST_TABLE_TITLES: Record<BastTypeValue, string> = {
  GOODS: "Daftar Barang",
  WORK: "Daftar Pekerjaan",
  SERVICES: "INFORMASI LAYANAN", 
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
  billing: "INFORMASI PENAGIHAN",
  customerName: "Nama Pelanggan",
  contractInfo: "Informasi Kontrak",
  servicePeriod: "Masa Layanan",
  additionalInfo: "Informasi Tambahan",
  notes: "Catatan",
  draftWatermark: "DRAFT",
  page: (current: number, total: number) => `Halaman ${current} dari ${total}`,
} as const;