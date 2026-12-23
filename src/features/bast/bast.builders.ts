import type { PartyRoleValue } from "@/features/parties/party.constants";
import { collapseWhitespace, emptyToNull } from "@/lib/text";
import { ValidationError } from "@/server/errors";
import { BAST_REFERENCE_FIELDS, type BastTypeValue, type CompanySideValue } from "./bast.constants";
import type { BastItemRow, BastTypeDetails } from "./bast.types";
import type { BastDraftInput } from "./schemas/bast-draft.schema";

/** Perusahaan menjadi penyerah, penerima, atau tidak keduanya. Tidak boleh dua-duanya. */
export function deriveCompanySide(
  input: Pick<BastDraftInput, "handover" | "receiver">,
): CompanySideValue {
  const handoverIsCompany = input.handover.source === "COMPANY";
  const receiverIsCompany = input.receiver.source === "COMPANY";

  if (handoverIsCompany && receiverIsCompany) {
    throw new ValidationError("Perusahaan tidak dapat menjadi penyerah sekaligus penerima.", {
      receiver: ["Perusahaan tidak dapat menjadi penyerah sekaligus penerima."],
    });
  }
  if (handoverIsCompany) return "HANDOVER";
  if (receiverIsCompany) return "RECEIVER";
  return "NONE";
}

/** Role awal untuk pihak baru: lawan perusahaan adalah Vendor bila perusahaan menerima, selain itu Customer. */
export function defaultNewPartyRole(companySide: CompanySideValue): PartyRoleValue {
  return companySide === "RECEIVER" ? "VENDOR" : "CUSTOMER";
}

function attributesOf(entries: Record<string, string>): Record<string, string> | null {
  const filled = Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== ""));
  return Object.keys(filled).length > 0 ? filled : null;
}

/** Hanya field yang relevan untuk jenisnya yang disimpan; sisa isian dari jenis lain diabaikan. */
export function buildBastItemRows(input: Pick<BastDraftInput, "type" | "items">): BastItemRow[] {
  const { type } = input;

  return input.items.map((item, index) => ({
    lineNo: index + 1,
    name: collapseWhitespace(item.name),
    description: emptyToNull(item.description),
    quantity: type === "GOODS" ? item.quantity : null,
    unit: type === "GOODS" ? item.unit : null,
    notes: emptyToNull(item.notes),
    attributes:
      type === "GOODS"
        ? attributesOf({ condition: item.condition })
        : type === "WORK"
          ? attributesOf({
              result: item.result,
              completionDate: item.completionDate,
              workLocation: item.workLocation,
            })
          : null,
  }));
}

/** Detail tingkat dokumen hanya ada untuk BAST jasa (keputusan D-7). */
export function buildTypeDetails(
  input: Pick<BastDraftInput, "type" | "serviceDetails">,
): BastTypeDetails | null {
  if (input.type !== "SERVICES") return null;

  const details: BastTypeDetails = {
    periodStart: emptyToNull(input.serviceDetails.periodStart),
    periodEnd: emptyToNull(input.serviceDetails.periodEnd),
    contractInfo: emptyToNull(input.serviceDetails.contractInfo),
    additionalInfo: emptyToNull(input.serviceDetails.additionalInfo),
  };

  return Object.values(details).every((value) => value === null) ? null : details;
}

/** Hanya field yang diisi yang disimpan. Semua kosong menghasilkan null. */
export function buildReferenceFields(
  fields: BastDraftInput["referenceFields"],
): Record<string, string> | null {
  const filled: Record<string, string> = {};

  for (const { key } of BAST_REFERENCE_FIELDS) {
    if (fields[key] !== "") filled[key] = fields[key];
  }
  return Object.keys(filled).length > 0 ? filled : null;
}

/** Redaksi dianggap belum diubah bila kosong atau sama dengan salah satu redaksi awal. */
export function isUntouchedStatement(
  statement: string,
  defaults: Record<BastTypeValue, string>,
): boolean {
  return statement === "" || Object.values(defaults).includes(statement);
}