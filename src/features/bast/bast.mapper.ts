import { z } from "zod";
import type { NumberingMethodValue } from "@/features/documents/document.constants";
import { parsePartySnapshot } from "@/features/parties/party-snapshot";
import { formatDateOnly } from "@/lib/date-only";
import {
  BAST_REFERENCE_FIELDS,
  type BastTypeValue,
  type CompanySideValue,
} from "./bast.constants";
import { defaultNewPartyRole } from "./bast.builders";
import type { BastDraftInput } from "./schemas/bast-draft.schema";
import type { PartyOption } from "@/features/parties/party.types";
import type { Signer } from "./bast-signer";

type DecimalLike = { toFixed(decimalPlaces?: number): string };

/** Bentuk minimal record BAST yang dibutuhkan; record Prisma memenuhinya. */
export type BastRecordForForm = {
  type: BastTypeValue;
  numberingMethod: NumberingMethodValue;
  documentNumber: string | null;
  documentDate: Date;
  location: string | null;
  statement: string | null;
  notes: string | null;
  companySide: CompanySideValue;
  handoverPartyId: string | null;
  handoverSnapshot: unknown;
  handoverSignerName: string | null;
  handoverSignerTitle: string | null;
  receiverPartyId: string | null;
  receiverSnapshot: unknown;
  receiverSignerName: string | null;
  receiverSignerTitle: string | null;
  letterheadId: string | null;
  typeDetails: unknown;
  referenceFields: unknown;
  version: number;
  items: {
    name: string;
    description: string | null;
    quantity: DecimalLike | null;
    unit: string | null;
    notes: string | null;
    attributes: unknown;
  }[];
};

const stringRecord = z.record(z.string(), z.string());
const typeDetailsSchema = z.object({
  periodStart: z.string().nullable(),
  periodEnd: z.string().nullable(),
  contractInfo: z.string().nullable(),
  additionalInfo: z.string().nullable(),
});

function toPartyFormValue(
  side: "HANDOVER" | "RECEIVER",
  partyId: string | null,
  snapshot: unknown,
  companySide: CompanySideValue,
): BastDraftInput["handover"] {
  if (companySide === side) return { source: "COMPANY" };
  if (partyId) return { source: "MASTER", partyId };

  const party = parsePartySnapshot(snapshot);
  return {
    source: "NEW",
    name: party.name,
    address: party.address ?? "",
    phone: party.phone ?? "",
    email: party.email ?? "",
    taxNumber: party.taxNumber ?? "",
    contactName: party.contactName ?? "",
    saveToMaster: false,
    role: defaultNewPartyRole(companySide),
  };
}

function toReferenceFormValues(value: unknown): BastDraftInput["referenceFields"] {
  const stored = stringRecord.safeParse(value).data ?? {};
  const entries = BAST_REFERENCE_FIELDS.map(({ key }) => [key, stored[key] ?? ""]);

  // Kunci berasal dari BAST_REFERENCE_FIELDS yang disinkronkan dengan skema oleh tes.
  return Object.fromEntries(entries) as BastDraftInput["referenceFields"];
}

function toServiceFormValues(value: unknown): BastDraftInput["serviceDetails"] {
  const details = typeDetailsSchema.safeParse(value).data;
  return {
    periodStart: details?.periodStart ?? "",
    periodEnd: details?.periodEnd ?? "",
    contractInfo: details?.contractInfo ?? "",
    additionalInfo: details?.additionalInfo ?? "",
  };
}

function toItemFormValue(item: BastRecordForForm["items"][number]): BastDraftInput["items"][number] {
  const attributes = stringRecord.safeParse(item.attributes).data ?? {};

  return {
    name: item.name,
    description: item.description ?? "",
    quantity: item.quantity?.toFixed() ?? "",
    unit: item.unit ?? "",
    condition: attributes.condition ?? "",
    result: attributes.result ?? "",
    completionDate: attributes.completionDate ?? "",
    workLocation: attributes.workLocation ?? "",
    closedWorkOrderNumber: attributes.closedWorkOrderNumber ?? "",
    installationId: attributes.installationId ?? "",
    int: attributes.int ?? "",
    iix: attributes.iix ?? "",
    installationAddress: attributes.installationAddress ?? "",
    notes: item.notes ?? "",
  };
}

export function toBastFormValues(bast: BastRecordForForm): { values: BastDraftInput; version: number } {
  return {
    version: bast.version,
    values: {
      type: bast.type,
      numberingMethod: bast.numberingMethod,
      // Nomor otomatis tidak diedit di form; hanya nomor manual yang menjadi isian.
      documentNumber: bast.numberingMethod === "MANUAL" ? (bast.documentNumber ?? "") : "",
      documentDate: formatDateOnly(bast.documentDate),
      location: bast.location ?? "",
      statement: bast.statement ?? "",
      notes: bast.notes ?? "",
      handover: toPartyFormValue("HANDOVER", bast.handoverPartyId, bast.handoverSnapshot, bast.companySide),
      handoverSignerName: bast.handoverSignerName ?? "",
      handoverSignerTitle: bast.handoverSignerTitle ?? "",
      receiver: toPartyFormValue("RECEIVER", bast.receiverPartyId, bast.receiverSnapshot, bast.companySide),
      receiverSignerName: bast.receiverSignerName ?? "",
      receiverSignerTitle: bast.receiverSignerTitle ?? "",
      letterheadId: bast.letterheadId ?? "",
      referenceFields: toReferenceFormValues(bast.referenceFields),
      serviceDetails: toServiceFormValues(bast.typeDetails),
      items: bast.items.map(toItemFormValue),
    },
  };
}

export const EMPTY_BAST_ITEM: BastDraftInput["items"][number] = {
  name: "",
  description: "",
  quantity: "1",
  unit: "",
  condition: "",
  result: "",
  completionDate: "",
  workLocation: "",
  closedWorkOrderNumber: "",
  installationId: "",
  int: "",
  iix: "",
  installationAddress: "",
  notes: "",
};

type EmptyFormOptions = {
  today: string;
  defaultLetterheadId: string;
  statementDefaults: Record<BastTypeValue, string>;
  companySigner: Signer;
  notesDefault: string;
};

/** Nilai awal form BAST baru: BAST barang, perusahaan sebagai penyerah. */
export function buildEmptyBastForm(options: EmptyFormOptions): BastDraftInput {
  return {
    type: "GOODS",
    numberingMethod: "AUTO",
    documentNumber: "",
    documentDate: options.today,
    location: "",
    statement: options.statementDefaults.GOODS,
    notes: options.notesDefault,
    handover: { source: "COMPANY" },
    handoverSignerName: options.companySigner.name,
    handoverSignerTitle: options.companySigner.title,
    receiver: { source: "MASTER", partyId: "" },
    receiverSignerName: "",
    receiverSignerTitle: "",
    letterheadId: options.defaultLetterheadId,
    referenceFields: toReferenceFormValues(null),
    serviceDetails: toServiceFormValues(null),
    items: [{ ...EMPTY_BAST_ITEM }],
  };
}

/** Pihak dari master yang sudah terpilih, untuk ditampilkan saat draft dibuka kembali. */
export function toInitialParty(partyId: string | null, snapshot: unknown): PartyOption | null {
  return partyId ? { id: partyId, ...parsePartySnapshot(snapshot) } : null;
}