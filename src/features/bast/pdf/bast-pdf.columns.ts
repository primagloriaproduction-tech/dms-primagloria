import { formatLongDate } from "@/lib/format-date";
import { formatQuantity } from "@/lib/format-number";
import { parseDateOnly } from "@/lib/date-only";
import type { BastTypeValue } from "../bast.constants";
import type { BastPdfCell, BastPdfColumn } from "./bast-pdf.types";

export type ItemForPdf = {
  name: string;
  description: string | null;
  quantity: { toFixed(decimalPlaces?: number): string } | null;
  unit: string | null;
  notes: string | null;
  attributes: Record<string, string>;
};

type RowContext = { no: number; documentNumberText: string };
type ColumnDefinition = BastPdfColumn & {
  cell: (item: ItemForPdf, context: RowContext) => BastPdfCell;
};

const cell = (text: string | null | undefined, note: string | null = null): BastPdfCell => ({
  text: text || "-",
  note,
});

const joinNotes = (...parts: (string | null)[]) => parts.filter(Boolean).join("\n") || null;

const longDate = (value: string | undefined) => {
  const date = value ? parseDateOnly(value) : null;
  return date ? formatLongDate(date) : null;
};

const quantityText = ({ quantity, unit }: ItemForPdf) =>
  quantity ? `${formatQuantity(quantity.toFixed(3))} ${unit ?? ""}`.trim() : null;

const numberColumn: ColumnDefinition = {
  label: "No",
  widthPercent: 6,
  cell: (_item, { no }) => cell(String(no)),
};

export const BAST_PDF_COLUMNS: Record<BastTypeValue, ColumnDefinition[]> = {
  GOODS: [
    numberColumn,
    { label: "Nama Barang", widthPercent: 40, cell: (i) => cell(i.name, i.description) },
    { label: "Jumlah", widthPercent: 14, cell: (i) => cell(quantityText(i)) },
    { label: "Kondisi", widthPercent: 18, cell: (i) => cell(i.attributes.condition) },
    { label: "Catatan", widthPercent: 22, cell: (i) => cell(i.notes) },
  ],
  WORK: [
    numberColumn,
    { label: "Pekerjaan", widthPercent: 28, cell: (i) => cell(i.name, i.description) },
    { label: "Hasil", widthPercent: 24, cell: (i) => cell(i.attributes.result) },
    { label: "Selesai", widthPercent: 15, cell: (i) => cell(longDate(i.attributes.completionDate)) },
    { label: "Lokasi", widthPercent: 13, cell: (i) => cell(i.attributes.workLocation) },
    { label: "Keterangan", widthPercent: 14, cell: (i) => cell(i.notes) },
  ],
  SERVICES: [
    { label: "BAST Number", widthPercent: 13, cell: (_i, c) => cell(c.documentNumberText) },
    {
      label: "Closed Work Order Number",
      widthPercent: 13,
      cell: (i) => cell(i.attributes.closedWorkOrderNumber),
    },
    { label: "Installation ID", widthPercent: 12, cell: (i) => cell(i.attributes.installationId) },
    {
      label: "Item Description",
      widthPercent: 19,
      cell: (i) => cell(i.name, joinNotes(i.description, i.notes)),
    },
    { label: "INT", widthPercent: 7, cell: (i) => cell(i.attributes.int) },
    { label: "IIX", widthPercent: 7, cell: (i) => cell(i.attributes.iix) },
    {
      label: "Installation Address",
      widthPercent: 29,
      cell: (i) => cell(i.attributes.installationAddress),
    },
  ],
};