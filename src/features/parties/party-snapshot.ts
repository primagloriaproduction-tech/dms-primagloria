import { z } from "zod";

export const partySnapshotSchema = z.object({
  name: z.string(),
  address: z.string().nullable(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  taxNumber: z.string().nullable(),
  contactName: z.string().nullable(),
});
import type { CompanySnapshot } from "@/features/company/company-snapshot";

export type PartySnapshot = z.infer<typeof partySnapshotSchema>;

/** Hanya field identitas yang diambil, sehingga id, catatan, dan metadata master tidak ikut tersimpan. */
export function toPartySnapshot(party: PartySnapshot): PartySnapshot {
  return {
    name: party.name,
    address: party.address,
    phone: party.phone,
    email: party.email,
    taxNumber: party.taxNumber,
    contactName: party.contactName,
  };
}

/** Kolom snapshot bertipe JSON di database, jadi dibaca ulang dengan validasi. */
export function parsePartySnapshot(value: unknown): PartySnapshot {
  return partySnapshotSchema.parse(value);
}

/** Perusahaan sebagai salah satu pihak dokumen. Memakai nama legal bila ada. */
export function partySnapshotFromCompany(
  company: Pick<
    CompanySnapshot,
    "companyName" | "legalName" | "address" | "phone" | "email" | "taxNumber"
  >,
): PartySnapshot {
  return {
    name: company.legalName ?? company.companyName,
    address: company.address,
    phone: company.phone,
    email: company.email,
    taxNumber: company.taxNumber,
    contactName: null,
  };
}