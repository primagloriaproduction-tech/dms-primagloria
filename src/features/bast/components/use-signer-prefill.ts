"use client";

import { useState } from "react";
import type { UseFormGetValues, UseFormSetValue } from "react-hook-form";
import type { BastSide } from "../bast.constants";
import { autoSignerFor, shouldReplaceSigner, type Signer } from "../bast-signer";
import type { BastDraftInput, BastPartyInput } from "../schemas/bast-draft.schema";

const SIGNER_FIELDS = {
  handover: { name: "handoverSignerName", title: "handoverSignerTitle" },
  receiver: { name: "receiverSignerName", title: "receiverSignerTitle" },
} as const;

type Options = {
  getValues: UseFormGetValues<BastDraftInput>;
  setValue: UseFormSetValue<BastDraftInput>;
  companySigner: Signer;
};

const EMPTY_SIGNERS: Record<BastSide, Signer> = {
  handover: { name: "", title: "" },
  receiver: { name: "", title: "" },
};

/**
 * Mengisi nama dan jabatan penandatangan otomatis saat pihak berganti. Isian hanya ditimpa bila
 * masih kosong atau masih hasil isian otomatis sebelumnya, sehingga ketikan Anda tidak pernah hilang.
 */
export function useSignerPrefill({ getValues, setValue, companySigner }: Options) {
  const [lastAuto, setLastAuto] = useState(EMPTY_SIGNERS);

  return function prefillSigner(side: BastSide, party: BastPartyInput, masterContactName?: string) {
    const auto = autoSignerFor(party, companySigner, masterContactName);
    const filled = { ...lastAuto[side] };

    for (const key of ["name", "title"] as const) {
      const field = SIGNER_FIELDS[side][key];

      if (shouldReplaceSigner(getValues(field), lastAuto[side][key])) {
        setValue(field, auto[key], { shouldDirty: true });
        filled[key] = auto[key];
      }
    }

    setLastAuto((previous) => ({ ...previous, [side]: filled }));
  };
}