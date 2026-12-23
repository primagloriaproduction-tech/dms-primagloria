import type { LetterheadAlignmentValue, LetterheadScopeValue } from "./letterhead.constants";
import type { LetterheadView } from "./letterhead.types";

type DecimalLike = { toFixed(decimalPlaces?: number): string };

/** Bentuk minimal record kop yang dibutuhkan; record Prisma memenuhinya. */
export type LetterheadRecordForView = {
  id: string;
  name: string;
  scope: LetterheadScopeValue;
  mimeType: string;
  widthPx: number;
  heightPx: number;
  fileSizeBytes: number;
  widthMm: DecimalLike;
  alignment: LetterheadAlignmentValue;
  marginTopMm: DecimalLike;
  gapBottomMm: DecimalLike;
  isActive: boolean;
  isDefault: boolean;
  _count?: { basts: number };
};

export function toLetterheadView(record: LetterheadRecordForView): LetterheadView {
  return {
    id: record.id,
    name: record.name,
    scope: record.scope,
    mimeType: record.mimeType,
    widthPx: record.widthPx,
    heightPx: record.heightPx,
    fileSizeBytes: record.fileSizeBytes,
    widthMm: record.widthMm.toFixed(),
    alignment: record.alignment,
    marginTopMm: record.marginTopMm.toFixed(),
    gapBottomMm: record.gapBottomMm.toFixed(),
    isActive: record.isActive,
    isDefault: record.isDefault,
    usageCount: record._count?.basts ?? null,
  };
}