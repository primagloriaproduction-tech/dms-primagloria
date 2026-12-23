import { z } from "zod";

export const optionalText = (max: number) =>
  z.string().trim().max(max, `Maksimal ${max} karakter.`);

export const requiredText = (label: string, max: number) =>
  z.string().trim().min(1, `${label} wajib diisi.`).max(max, `Maksimal ${max} karakter.`);

export const optionalEmail = (max = 150) =>
  optionalText(max).refine(
    (value) => value === "" || z.email().safeParse(value).success,
    "Format email tidak valid.",
  );

import { parseDateOnly } from "@/lib/date-only";

export const requiredDate = (label: string) =>
  z
    .string()
    .trim()
    .refine((value) => parseDateOnly(value) !== null, `${label} tidak valid.`);

export const optionalDate = (label: string) =>
  z
    .string()
    .trim()
    .refine((value) => value === "" || parseDateOnly(value) !== null, `${label} tidak valid.`);