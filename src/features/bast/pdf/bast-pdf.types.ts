import type { TextSegment } from "./statement-format";

export type BastPdfField = { label: string; value: string };
export type BastPdfSection = { title: string | null; fields: BastPdfField[] };
export type BastPdfParty = { heading: string; name: string; details: string[] };
export type BastPdfColumn = { label: string; widthPercent: number };
export type BastPdfCell = { text: string; note: string | null };
export type BastPdfSignature = { heading: string; name: string };
import type { LetterheadPlacement } from "@/features/letterheads/letterhead.placement";

export type BastPdfLetterhead = {
  data: Buffer;
  format: "png" | "jpg";
  placement: LetterheadPlacement;
};

/** Data siap tampil: semua angka dan tanggal sudah berupa teks. */
export type BastPdfData = {
  isDraft: boolean;
  companyName: string;
  title: string;
  documentNumberText: string;
  headerFields: BastPdfField[];
  parties: BastPdfParty[];
  sections: BastPdfSection[];
  table: { title: string; columns: BastPdfColumn[]; rows: BastPdfCell[][] };
  statement: TextSegment[];
  notes: string | null;
  dateline: string;
  signatures: BastPdfSignature[];

};