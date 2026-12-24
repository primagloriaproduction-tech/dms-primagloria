import { z } from "zod";
import { optionalEmail, optionalText, requiredText } from "@/lib/schemas/fields";

function isHttpUrl(value: string): boolean {
  if (value === "") return true;
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}

// Semua field berupa string (kosong = tidak diisi). Normalisasi ke null dilakukan di service.
export const companyProfileSchema = z.object({
  companyName: requiredText("Nama perusahaan", 150),
  legalName: optionalText(200),
  address: requiredText("Alamat", 500),
  phone: optionalText(50),
  email: optionalEmail(150),
  website: optionalText(200).refine(isHttpUrl, "Website harus diawali http:// atau https://."),
  taxNumber: optionalText(50), // NPWP: teks bebas (keputusan E-3)
  defaultPoTerms: optionalText(2000),
  defaultBastStatementGoods: optionalText(5000),
  defaultBastStatementWork: optionalText(5000),
  defaultBastStatementServices: optionalText(5000),
  defaultSignerName: optionalText(150),
  defaultSignerTitle: optionalText(100),
  defaultBastNotes: optionalText(2000),
});

export type CompanyProfileInput = z.infer<typeof companyProfileSchema>;