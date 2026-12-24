import "server-only";
import { getCompanyProfile } from "@/features/company/services/company.service";
import {
  getLetterheadView,
  listSelectableLetterheads,
} from "@/features/letterheads/services/letterhead.service";
import type { BastTypeValue } from "../bast.constants";
import type { Signer } from "../bast-signer";

export type BastFormContext = {
  /** Kop yang dapat dipilih, ditambah kop yang sudah terpasang pada draft (bila ada). */
  letterheads: Awaited<ReturnType<typeof listSelectableLetterheads>>;
  companyName: string;
  companySigner: Signer;
  statementDefaults: Record<BastTypeValue, string>;
  notesDefault: string;
};

export async function loadBastFormContext(
  attachedLetterheadId: string | null,
): Promise<BastFormContext> {
  const [company, selectable] = await Promise.all([
    getCompanyProfile(),
    listSelectableLetterheads(),
  ]);

  const letterheads = [...selectable];
  if (attachedLetterheadId && !letterheads.some(({ id }) => id === attachedLetterheadId)) {
    letterheads.push(await getLetterheadView(attachedLetterheadId));
  }

  return {
    letterheads,
    companyName: company.legalName ?? company.companyName,
    companySigner: {
      name: company.defaultSignerName ?? "",
      title: company.defaultSignerTitle ?? "",
    },
    statementDefaults: {
      GOODS: company.defaultBastStatementGoods ?? "",
      WORK: company.defaultBastStatementWork ?? "",
      SERVICES: company.defaultBastStatementServices ?? "",
    },
    notesDefault: company.defaultBastNotes ?? "",
  };
}