import { z } from "zod";
import { requiredText } from "@/lib/schemas/fields";
import { LETTERHEAD_ALIGNMENTS, LETTERHEAD_SCOPES } from "../letterhead.constants";

const MM_PATTERN = /^\d{1,3}(\.\d{1,2})?$/;

const millimeters = (label: string, min: number, max: number) =>
  z
    .string()
    .trim()
    .regex(MM_PATTERN, `${label} tidak valid (angka, desimal pakai titik).`)
    .refine(
      (value) => Number(value) >= min && Number(value) <= max,
      `${label} harus antara ${min} dan ${max} mm.`,
    );

export const letterheadSettingsSchema = z.object({
  name: requiredText("Nama kop", 100),
  widthMm: millimeters("Lebar", 20, 210),
  alignment: z.enum(LETTERHEAD_ALIGNMENTS),
  marginTopMm: millimeters("Margin atas", 0, 100),
  gapBottomMm: millimeters("Jarak ke judul", 0, 100),
});

export const letterheadUploadSchema = z
  .object({
    name: z.string().trim().max(100, "Maksimal 100 karakter."),
    scope: z.enum(LETTERHEAD_SCOPES),
    makeDefault: z.boolean(),
  })
  .superRefine((data, ctx) => {
    if (data.scope === "LIBRARY" && data.name === "") {
      ctx.addIssue({
        code: "custom",
        path: ["name"],
        message: "Nama kop wajib diisi untuk kop library.",
      });
    }
    if (data.scope === "DOCUMENT_ONLY" && data.makeDefault) {
      ctx.addIssue({
        code: "custom",
        path: ["makeDefault"],
        message: "Kop sekali pakai tidak dapat menjadi default.",
      });
    }
  });

export type LetterheadSettingsInput = z.infer<typeof letterheadSettingsSchema>;
export type LetterheadUploadInput = z.infer<typeof letterheadUploadSchema>;