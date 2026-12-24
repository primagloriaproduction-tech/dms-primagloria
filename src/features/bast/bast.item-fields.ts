import type { BastTypeValue } from "./bast.constants";
import type { BastItemInput } from "./schemas/bast-draft.schema";

export type ItemFieldConfig = {
  name: keyof BastItemInput;
  label: string;
  input: "text" | "textarea" | "date" | "decimal";
  /** Mengisi lebar penuh baris. */
  wide?: boolean;
  placeholder?: string;
};

export const BAST_ITEM_SECTION_TITLES: Record<BastTypeValue, string> = {
  GOODS: "Daftar barang",
  WORK: "Daftar pekerjaan",
  SERVICES: "Daftar layanan",
};

export const BAST_ITEM_NOUNS: Record<BastTypeValue, string> = {
  GOODS: "Barang",
  WORK: "Pekerjaan",
  SERVICES: "Layanan",
};

// Field untuk tiap jenis mengikuti PRD 4.4. Nama field harus sesuai dengan skema item.
export const BAST_ITEM_FIELDS: Record<BastTypeValue, ItemFieldConfig[]> = {
  GOODS: [
    { name: "name", label: "Nama barang", input: "text", wide: true },
    { name: "description", label: "Deskripsi", input: "textarea", wide: true },
    { name: "quantity", label: "Kuantitas", input: "decimal" },
    { name: "unit", label: "Satuan", input: "text", placeholder: "Contoh: unit" },
    { name: "condition", label: "Kondisi barang", input: "text" },
    { name: "notes", label: "Catatan", input: "text" },
  ],
  WORK: [
    { name: "name", label: "Nama pekerjaan", input: "text", wide: true },
    { name: "description", label: "Deskripsi pekerjaan", input: "textarea", wide: true },
    { name: "result", label: "Hasil pekerjaan", input: "textarea", wide: true },
    { name: "completionDate", label: "Tanggal penyelesaian", input: "date" },
    { name: "workLocation", label: "Lokasi pekerjaan", input: "text" },
    { name: "notes", label: "Keterangan", input: "text", wide: true },
  ],
  SERVICES: [
    { name: "name", label: "Nama layanan (Item Description)", input: "text", wide: true },
    { name: "description", label: "Deskripsi layanan", input: "textarea", wide: true },
    { name: "closedWorkOrderNumber", label: "Closed Work Order Number", input: "text" },
    { name: "installationId", label: "Installation ID", input: "text" },
    { name: "int", label: "INT", input: "text" },
    { name: "iix", label: "IIX", input: "text" },
    { name: "installationAddress", label: "Installation Address", input: "textarea", wide: true },
    { name: "notes", label: "Catatan", input: "text", wide: true },
  ],
};

/** Field item yang disimpan di kolom `attributes`, per jenis BAST. */
export const BAST_ITEM_ATTRIBUTE_KEYS: Record<BastTypeValue, (keyof BastItemInput)[]> = {
  GOODS: ["condition"],
  WORK: ["result", "completionDate", "workLocation"],
  SERVICES: ["closedWorkOrderNumber", "installationId", "int", "iix", "installationAddress"],
};