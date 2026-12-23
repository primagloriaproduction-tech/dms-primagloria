import { z } from "zod";
import { COMPANY_PLACEHOLDER_PREFIX } from "./company.constants";

export const companySnapshotSchema = z.object({
  companyName: z.string(),
  legalName: z.string().nullable(),
  address: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  website: z.string().nullable(),
  taxNumber: z.string().nullable(),
  logoStorageKey: z.string().nullable(), // immutable, jadi PDF lama selalu bisa dirender ulang
  logoMimeType: z.string().nullable(),
});

export type CompanySnapshot = z.infer<typeof companySnapshotSchema>;

/** Hanya field identitas yang diambil; metadata profil tidak ikut tersimpan. */
export function toCompanySnapshot(profile: CompanySnapshot): CompanySnapshot {
  return {
    companyName: profile.companyName,
    legalName: profile.legalName,
    address: profile.address,
    phone: profile.phone,
    email: profile.email,
    website: profile.website,
    taxNumber: profile.taxNumber,
    logoStorageKey: profile.logoStorageKey,
    logoMimeType: profile.logoMimeType,
  };
}

/** Kolom snapshot bertipe JSON di database, jadi dibaca ulang dengan validasi. */
export function parseCompanySnapshot(value: unknown): CompanySnapshot {
  return companySnapshotSchema.parse(value);
}

/** Profil dianggap siap dipakai di dokumen resmi bila nama dan alamat sudah diisi sungguhan. */
export function isCompanyProfileReady(
  company: Pick<CompanySnapshot, "companyName" | "address">,
): boolean {
  return (
    company.companyName.trim() !== "" &&
    company.address.trim() !== "" &&
    !company.address.startsWith(COMPANY_PLACEHOLDER_PREFIX)
  );
}