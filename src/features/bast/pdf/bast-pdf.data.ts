import { z } from "zod";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import {
  parsePartySnapshot,
  partySnapshotFromCompany,
  type PartySnapshot,
} from "@/features/parties/party-snapshot";
import { formatLongDate } from "@/lib/format-date";
import {
  BAST_REFERENCE_FIELDS,
  type BastReferenceKey,
  type BastTypeValue,
  type CompanySideValue,
} from "../bast.constants";
import { BAST_PDF_COLUMNS } from "./bast-pdf.columns";
import { BAST_PDF_LABELS as L, BAST_PDF_TITLES, BAST_TABLE_TITLES } from "./bast-pdf.labels";
import type {
  BastPdfData,
  BastPdfField,
  BastPdfParty,
  BastPdfSection,
  BastPdfSignature,
} from "./bast-pdf.types";
import { parseStatement } from "./statement-format";

/** Bentuk minimal record BAST yang dibutuhkan; record Prisma memenuhinya. */
export type BastRecordForPdf = {
  type: BastTypeValue;
  documentNumber: string | null;
  documentDate: Date;
  location: string | null;
  statement: string | null;
  notes: string | null;
  companySide: CompanySideValue;
  handoverSnapshot: unknown;
  handoverSignerName: string | null;
  handoverSignerTitle: string | null;
  receiverSnapshot: unknown;
  receiverSignerName: string | null;
  receiverSignerTitle: string | null;
  typeDetails: unknown;
  referenceFields: unknown;
  items: {
    name: string;
    description: string | null;
    quantity: { toFixed(decimalPlaces?: number): string } | null;
    unit: string | null;
    notes: string | null;
    attributes: unknown;
  }[];
};

const stringRecord = z.record(z.string(), z.string().nullable());
const BILLING_KEYS: BastReferenceKey[] = ["billingStartDate", "contractPeriod", "currencyId"];

function toStrings(value: unknown): Record<string, string> {
  const entries = Object.entries(stringRecord.safeParse(value).data ?? {});
  return Object.fromEntries(entries.filter((entry): entry is [string, string] => Boolean(entry[1])));
}

/** "2026-12-24" menjadi "24/12/2026". */
const shortDate = (value: string | undefined) => value?.split("-").reverse().join("/") ?? "";

const filled = (fields: BastPdfField[]) => fields.filter(({ value }) => value !== "");

const section = (title: string, fields: BastPdfField[]): BastPdfSection[] => {
  const visible = filled(fields);
  return visible.length > 0 ? [{ title, fields: visible }] : [];
};

function referenceFields(values: Record<string, string>, keys: BastReferenceKey[]): BastPdfField[] {
  return BAST_REFERENCE_FIELDS.filter(({ key }) => keys.includes(key)).map(({ key, label }) => ({
    label,
    value: key === "billingStartDate" ? shortDate(values[key]) : (values[key] ?? ""),
  }));
}

function serviceSections(bast: BastRecordForPdf, customerName: string): BastPdfSection[] {
  const reference = toStrings(bast.referenceFields);
  const details = toStrings(bast.typeDetails);
  const [customerId, contractId] = referenceFields(reference, ["customerId", "contractId"]);
  const period = [details.periodStart, details.periodEnd].map(shortDate).filter(Boolean);

  return [
    {
      title: null,
      fields: filled([customerId, { label: L.customerName, value: customerName }, contractId]),
    },
    ...section(L.billing, [
      ...referenceFields(reference, BILLING_KEYS),
      { label: L.servicePeriod, value: period.join(" - ") },
      { label: L.contractInfo, value: details.contractInfo ?? "" },
      { label: L.additionalInfo, value: details.additionalInfo ?? "" },
    ]),
  ];
}

function toParty(heading: string, party: PartySnapshot): BastPdfParty {
  const details = [
    party.address,
    party.phone ? `${L.phone}: ${party.phone}` : null,
    party.email,
    party.taxNumber ? `${L.taxNumber}: ${party.taxNumber}` : null,
    party.contactName ? `${L.contact}: ${party.contactName}` : null,
  ].filter((line): line is string => Boolean(line));

  return { heading, name: party.name, details };
}

export function buildBastPdfData(
  bast: BastRecordForPdf,
  company: CompanySnapshot,
  options: { isDraft: boolean },
): BastPdfData {
  const isService = bast.type === "SERVICES";
  const documentNumberText = bast.documentNumber ?? L.draftNumber;
  const dateText = formatLongDate(bast.documentDate);

  // Sisi perusahaan memakai data perusahaan yang sama dengan yang akan dibekukan saat terbit.
  const resolveParty = (side: CompanySideValue, snapshot: unknown) =>
    bast.companySide === side ? partySnapshotFromCompany(company) : parsePartySnapshot(snapshot);
  const handover = resolveParty("HANDOVER", bast.handoverSnapshot);
  const receiver = resolveParty("RECEIVER", bast.receiverSnapshot);

  const handoverSignature: BastPdfSignature = {
    heading: bast.handoverSignerTitle ?? L.handover,
    name: bast.handoverSignerName ?? "",
  };
  const receiverSignature: BastPdfSignature = {
    heading: bast.receiverSignerTitle ?? L.receiver,
    name: bast.receiverSignerName ?? "",
  };

  const columns = BAST_PDF_COLUMNS[bast.type];
  const rows = bast.items.map((item, index) => {
    const row = { ...item, attributes: toStrings(item.attributes) };
    return columns.map((column) => column.cell(row, { no: index + 1, documentNumberText }));
  });

  return {
    isDraft: options.isDraft,
    companyName: company.legalName ?? company.companyName,
    title: BAST_PDF_TITLES[bast.type],
    documentNumberText,
    headerFields: filled([
      { label: L.number, value: documentNumberText },
      { label: L.date, value: dateText },
      { label: L.location, value: bast.location ?? "" },
    ]),
    parties: isService ? [] : [toParty(L.handover, handover), toParty(L.receiver, receiver)],
    sections: isService
      ? serviceSections(bast, receiver.name)
      : section(
          L.reference,
          referenceFields(
            toStrings(bast.referenceFields),
            BAST_REFERENCE_FIELDS.map(({ key }) => key),
          ),
        ),
    table: {
      title: BAST_TABLE_TITLES[bast.type],
      columns: columns.map(({ label, widthPercent }) => ({ label, widthPercent })),
      rows,
    },
    statement: parseStatement(bast.statement ?? ""),
    notes: bast.notes,
    dateline: [bast.location, dateText].filter(Boolean).join(", "),
    signatures: isService
      ? [receiverSignature, handoverSignature]
      : [handoverSignature, receiverSignature],
  };
}