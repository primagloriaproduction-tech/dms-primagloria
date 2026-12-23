import type { BastPartyInput } from "./schemas/bast-draft.schema";

export type Signer = { name: string; title: string };

/**
 * Isian awal penandatangan untuk sebuah pihak (keputusan K-6): perusahaan memakai penandatangan
 * bawaan Profil Perusahaan, pihak lain memakai nama kontaknya.
 */
export function autoSignerFor(
  party: BastPartyInput,
  companySigner: Signer,
  masterContactName = "",
): Signer {
  switch (party.source) {
    case "COMPANY":
      return companySigner;
    case "NEW":
      return { name: party.contactName, title: "" };
    case "MASTER":
      return { name: masterContactName, title: "" };
  }
}

/** Isian hanya boleh ditimpa bila masih kosong atau masih berupa hasil isian otomatis sebelumnya. */
export function shouldReplaceSigner(current: string, lastAutoFilled: string): boolean {
  return current === "" || current === lastAutoFilled;
}