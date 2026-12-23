import type { LetterheadAlignmentValue, LetterheadScopeValue } from "./letterhead.constants";

/** Bentuk yang aman dikirim ke komponen client: tanpa objek Decimal. */
export type LetterheadView = {
  id: string;
  name: string;
  scope: LetterheadScopeValue;
  mimeType: string;
  widthPx: number;
  heightPx: number;
  fileSizeBytes: number;
  widthMm: string;
  alignment: LetterheadAlignmentValue;
  marginTopMm: string;
  gapBottomMm: string;
  isActive: boolean;
  isDefault: boolean;
  /** Jumlah dokumen BAST yang memakai kop ini; null bila tidak dimuat. */
  usageCount: number | null;
};