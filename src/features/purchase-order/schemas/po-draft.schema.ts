import { z } from "zod";
import { optionalDate, optionalEmail, optionalText, requiredDate, requiredText } from "@/lib/schemas/fields";
import { DISCOUNT_TYPES, NUMBERING_METHODS, PO_MAX_ITEMS, PO_TYPES } from "../po.constants";

// Nilai uang dan kuantitas berupa string desimal dengan titik, sesuai batas kolom database.
const QUANTITY_PATTERN = /^\d{1,15}(\.\d{1,3})?$/; // Decimal(18,3)
const AMOUNT_PATTERN = /^\d{1,16}(\.\d{1,2})?$/; // Decimal(18,2)
const RATE_PATTERN = /^\d{1,3}(\.\d{1,2})?$/; // Decimal(5,2), batas 100 diperiksa oleh kalkulasi
const DOCUMENT_NUMBER_PATTERN = /^[A-Za-z0-9/._-]*$/;

export const poItemSchema = z.object({
  name: requiredText("Nama item", 200),
  description: optionalText(1000),
  quantity: z
    .string()
    .trim()
    .regex(QUANTITY_PATTERN, "Kuantitas tidak valid (maksimal 3 desimal, pakai titik)."),
  unit: requiredText("Satuan", 30),
  unitPrice: z
    .string()
    .trim()
    .regex(AMOUNT_PATTERN, "Harga tidak valid (maksimal 2 desimal, pakai titik)."),
  discountType: z.enum(DISCOUNT_TYPES),
  discountValue: z.string().trim().regex(AMOUNT_PATTERN, "Diskon tidak valid."),
  taxRate: z.string().trim().regex(RATE_PATTERN, "Tarif pajak tidak valid."),
});

const masterPartySchema = z.object({
  source: z.literal("MASTER"),
  partyId: z.string().min(1, "Pilih vendor."),
});

const newPartySchema = z.object({
  source: z.literal("NEW"),
  name: requiredText("Nama vendor", 200),
  address: optionalText(500),
  phone: optionalText(50),
  email: optionalEmail(150),
  taxNumber: optionalText(50),
  contactName: optionalText(150),
  saveToMaster: z.boolean(),
});

export const poPartySchema = z.discriminatedUnion("source", [masterPartySchema, newPartySchema]);

export const poDraftSchema = z
  .object({
    type: z.enum(PO_TYPES),
    numberingMethod: z.enum(NUMBERING_METHODS),
    documentNumber: z
      .string()
      .trim()
      .max(100, "Maksimal 100 karakter.")
      .regex(DOCUMENT_NUMBER_PATTERN, "Nomor hanya boleh huruf, angka, dan / . _ -"),
    documentDate: requiredDate("Tanggal dokumen"),
    reference: optionalText(100),
    deliveryDate: optionalDate("Tanggal pengiriman"),
    terms: optionalText(5000),
    notes: optionalText(2000),
    party: poPartySchema,
    items: z
      .array(poItemSchema)
      .min(1, "Minimal satu item.")
      .max(PO_MAX_ITEMS, `Maksimal ${PO_MAX_ITEMS} item.`),
  })
  .superRefine((data, ctx) => {
    if (data.numberingMethod === "MANUAL" && data.documentNumber === "") {
      ctx.addIssue({
        code: "custom",
        path: ["documentNumber"],
        message: "Nomor dokumen wajib diisi untuk penomoran manual.",
      });
    }
  });

export type PoDraftInput = z.infer<typeof poDraftSchema>;
export type PoPartyInput = PoDraftInput["party"];
export type PoItemInput = z.infer<typeof poItemSchema>;