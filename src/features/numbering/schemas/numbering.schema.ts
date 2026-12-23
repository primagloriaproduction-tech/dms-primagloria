import { z } from "zod";
import { validateTemplate } from "../document-number";
import {
  DOCUMENT_TYPES,
  PADDING_MAX,
  PADDING_MIN,
  PREFIX_MAX_LENGTH,
  RESET_POLICIES,
  TEMPLATE_MAX_LENGTH,
} from "../numbering.constants";

export const documentTypeSchema = z.enum(DOCUMENT_TYPES);

export const numberingConfigSchema = z
  .object({
    prefix: z
      .string()
      .trim()
      .min(1, "Prefix wajib diisi.")
      .max(PREFIX_MAX_LENGTH, `Maksimal ${PREFIX_MAX_LENGTH} karakter.`)
      .regex(/^[A-Za-z0-9-]+$/, "Prefix hanya boleh huruf, angka, dan tanda hubung."),
    formatTemplate: z
      .string()
      .trim()
      .min(1, "Format wajib diisi.")
      .max(TEMPLATE_MAX_LENGTH, `Maksimal ${TEMPLATE_MAX_LENGTH} karakter.`),
    padding: z
      .number({ error: `Padding harus berupa angka ${PADDING_MIN}-${PADDING_MAX}.` })
      .int("Padding harus bilangan bulat.")
      .min(PADDING_MIN, `Minimal ${PADDING_MIN}.`)
      .max(PADDING_MAX, `Maksimal ${PADDING_MAX}.`),
    resetPolicy: z.enum(RESET_POLICIES),
  })
  .superRefine((data, ctx) => {
    const message = validateTemplate(data.formatTemplate, data.resetPolicy);
    if (message) ctx.addIssue({ code: "custom", path: ["formatTemplate"], message });
  });

export type NumberingConfigInput = z.infer<typeof numberingConfigSchema>;