import type { Prisma } from "@/generated/prisma/client";

export type PartyValues = {
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  taxNumber: string | null;
  contactName: string | null;
  notes: string | null;
};

export type PartyWithRoles = Prisma.PartyGetPayload<{ include: { roles: true } }>;

export type SimilarParty = { id: string; name: string };

export type VendorOption = {
  id: string;
  name: string;
  address: string | null;
  phone: string | null;
  email: string | null;
  taxNumber: string | null;
  contactName: string | null;
};

/** Pilihan pihak di pemilih form. Bentuknya sama dengan opsi vendor. */
export type PartyOption = VendorOption;