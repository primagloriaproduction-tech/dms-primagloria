import { z } from "zod";
import { NUMBERING_METHODS } from "@/features/documents/document.constants";
import { PARTY_ROLES } from "@/features/parties/party.constants";
import {
  optionalDate,
  optionalEmail,
  optionalText,
  requiredDate,
  requiredText,
} from "@/lib/schemas/fields";
import { BAST_MAX_ITEMS, BAST_TYPES } from "../bast.constants";

const QUANTITY_PATTERN = /^(\d{1,15}(\.\d{1,3})?)?$/; // kosong diizinkan, wajibnya per jenis
const DOCUMENT_NUMBER_PATTERN = /^[A-Za-z0-9/._-]*$/;
const isZeroQuantity = (value: string) => /^0+(\.0+)?$/.test(value);

// ───────────── pihak ─────────────

const companyPartySchema = z.object({ source: z.literal("COMPANY") });

const masterPartySchema = z.object({
  source: z.literal("MASTER"),
  partyId: z.string().min(1, "Pilih pihak."),
});

const newPartySchema = z.object({
  source: z.literal("NEW"),
  name: requiredText("Nama pihak", 200),
  address: optionalText(500),
  phone: optionalText(50),
  email: optionalEmail(150),
  taxNumber: optionalText(50),
  contactName: optionalText(150),
  saveToMaster: z.boolean(),
  /** Role bila disimpan ke master data. */
  role: z.enum(PARTY_ROLES),
});

export const bastPartySchema = z.discriminatedUnion("source", [
  companyPartySchema,
  masterPartySchema,
  newPartySchema,
]);

// ───────────── item, referensi, jasa ─────────────

export const bastItemSchema = z.object({
  name: requiredText("Nama", 200),
  description: optionalText(1000),
  quantity: z
    .string()
    .trim()
    .regex(QUANTITY_PATTERN, "Kuantitas tidak valid (maksimal 3 desimal, pakai titik)."),
  unit: optionalText(30),
  condition: optionalText(100), // barang
  result: optionalText(1000), // pekerjaan
  completionDate: optionalDate("Tanggal penyelesaian"), // pekerjaan
  workLocation: optionalText(200), // pekerjaan
  closedWorkOrderNumber: optionalText(200), // jasa
  installationId: optionalText(200), // jasa
  int: optionalText(100), // jasa
  iix: optionalText(100), // jasa
  installationAddress: optionalText(500), // jasa
  notes: optionalText(500),
});

export const bastReferenceFieldsSchema = z.object({
  customerId: optionalText(200),
  contractId: optionalText(200),
  billingStartDate: optionalDate("Tanggal Mulai Penagihan"),
  contractPeriod: optionalText(200),
  currencyId: optionalText(50),
});

export const bastServiceDetailsSchema = z.object({
  periodStart: optionalDate("Tanggal mulai"),
  periodEnd: optionalDate("Tanggal selesai"),
  contractInfo: optionalText(500),
  additionalInfo: optionalText(1000),
});

// ───────────── dokumen ─────────────

export const bastDraftSchema = z
  .object({
    type: z.enum(BAST_TYPES),
    numberingMethod: z.enum(NUMBERING_METHODS),
    documentNumber: z
      .string()
      .trim()
      .max(100, "Maksimal 100 karakter.")
      .regex(DOCUMENT_NUMBER_PATTERN, "Nomor hanya boleh huruf, angka, dan / . _ -"),
    documentDate: requiredDate("Tanggal dokumen"),
    location: optionalText(150),
    statement: optionalText(5000),
    notes: optionalText(2000),

    handover: bastPartySchema,
    handoverSignerName: optionalText(150),
    handoverSignerTitle: optionalText(100),
    receiver: bastPartySchema,
    receiverSignerName: optionalText(150),
    receiverSignerTitle: optionalText(100),

    /** Id kop (library atau kop sekali pakai). Kosong = belum dipilih, wajib saat terbit. */
    letterheadId: z.string(),

    referenceFields: bastReferenceFieldsSchema,
    serviceDetails: bastServiceDetailsSchema,
    items: z
      .array(bastItemSchema)
      .min(1, "Minimal satu item.")
      .max(BAST_MAX_ITEMS, `Maksimal ${BAST_MAX_ITEMS} item.`),
  })
  .superRefine((data, ctx) => {
    const issue = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: "custom", path, message });

    if (data.numberingMethod === "MANUAL" && data.documentNumber === "") {
      issue(["documentNumber"], "Nomor dokumen wajib diisi untuk penomoran manual.");
    }

    if (data.handover.source === "COMPANY" && data.receiver.source === "COMPANY") {
      issue(["receiver"], "Perusahaan tidak dapat menjadi penyerah sekaligus penerima.");
    }

    if (data.type === "GOODS") {
      data.items.forEach((item, index) => {
        if (item.quantity === "" || isZeroQuantity(item.quantity)) {
          issue(["items", index, "quantity"], "Kuantitas wajib diisi dan lebih dari 0.");
        }
        if (item.unit === "") issue(["items", index, "unit"], "Satuan wajib diisi.");
      });
    }

    if (data.type === "SERVICES") {
      const { periodStart, periodEnd } = data.serviceDetails;
      if (periodStart && periodEnd && periodStart > periodEnd) {
        issue(["serviceDetails", "periodEnd"], "Tanggal selesai tidak boleh sebelum tanggal mulai.");
      }
    }
  });

export type BastDraftInput = z.infer<typeof bastDraftSchema>;
export type BastPartyInput = BastDraftInput["handover"];
export type BastItemInput = BastDraftInput["items"][number];