import type { NumberingMethodValue } from "@/features/documents/document.constants";
import type { PartySnapshot } from "@/features/parties/party-snapshot";
import type { BastTypeValue, CompanySideValue } from "./bast.constants";
import type { DocumentStatusValue } from "@/features/documents/document.constants";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import type { LetterheadSnapshot } from "./letterhead-snapshot";

/** Detail tingkat dokumen untuk BAST jasa. */
export type BastTypeDetails = {
  periodStart: string | null;
  periodEnd: string | null;
  contractInfo: string | null;
  additionalInfo: string | null;
};

/** Kolom header BAST yang ditulis service pada saat draft. */
export type BastHeaderData = {
  type: BastTypeValue;
  numberingMethod: NumberingMethodValue;
  documentNumber: string | null;
  documentDate: Date;
  location: string | null;
  statement: string | null;
  notes: string | null;
  companySide: CompanySideValue;
  handoverPartyId: string | null;
  handoverSnapshot: PartySnapshot;
  handoverName: string;
  handoverSignerName: string | null;
  handoverSignerTitle: string | null;
  receiverPartyId: string | null;
  receiverSnapshot: PartySnapshot;
  receiverName: string;
  receiverSignerName: string | null;
  receiverSignerTitle: string | null;
  typeDetails: BastTypeDetails | null;
  referenceFields: Record<string, string> | null;
  letterheadId: string | null;
};

export type BastItemRow = {
  lineNo: number;
  name: string;
  description: string | null;
  quantity: string | null;
  unit: string | null;
  notes: string | null;
  /** Barang: condition. Pekerjaan: result, completionDate, workLocation. Jasa: data instalasi. */
  attributes: Record<string, string> | null;
};

export type BastListItem = {
  id: string;
  type: BastTypeValue;
  status: DocumentStatusValue;
  documentNumber: string | null;
  documentDate: Date;
  handoverName: string;
  receiverName: string;
};

/** Data yang dibekukan saat draft diklaim untuk diterbitkan. */
export type BastIssueData = {
  documentNumber: string;
  companySnapshot: CompanySnapshot;
  handoverSnapshot: PartySnapshot;
  handoverName: string;
  receiverSnapshot: PartySnapshot;
  receiverName: string;
  letterheadSnapshot: LetterheadSnapshot;
  issuingStartedAt: Date;
};