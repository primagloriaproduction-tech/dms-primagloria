import type { LetterheadAlignmentValue } from "./letterhead.constants";

export const PAGE_WIDTH_MM = 210;
export const PAGE_HEIGHT_MM = 297;
export const PAGE_MARGIN_X_MM = 20;

const PRINTABLE_WIDTH_MM = PAGE_WIDTH_MM - 2 * PAGE_MARGIN_X_MM;

type PlacementInput = {
  widthMm: number;
  alignment: LetterheadAlignmentValue;
  marginTopMm: number;
  gapBottomMm: number;
  widthPx: number;
  heightPx: number;
};

export type LetterheadPlacement = {
  leftMm: number;
  topMm: number;
  widthMm: number;
  heightMm: number;
  /** Posisi atas judul dokumen: di bawah kop ditambah jarak ke judul. */
  titleTopMm: number;
};

/**
 * Satu-satunya sumber aturan penempatan kop pada halaman A4 potret. Dipakai oleh pratinjau di
 * Pengaturan dan oleh PDF BAST, sehingga keduanya selalu sama.
 *
 * Gambar yang selebar area cetak (170 mm) atau kurang mengikuti margin kiri-kanan. Gambar yang
 * lebih lebar membentang di seluruh lebar halaman.
 */
export function computeLetterheadPlacement(input: PlacementInput): LetterheadPlacement {
  const widthMm = Math.min(Math.max(input.widthMm, 0), PAGE_WIDTH_MM);
  const heightMm = (widthMm * input.heightPx) / input.widthPx; // rasio aspek asli

  const areaStart = widthMm > PRINTABLE_WIDTH_MM ? 0 : PAGE_MARGIN_X_MM;
  const areaEnd = widthMm > PRINTABLE_WIDTH_MM ? PAGE_WIDTH_MM : PAGE_WIDTH_MM - PAGE_MARGIN_X_MM;

  const leftMm =
    input.alignment === "LEFT"
      ? areaStart
      : input.alignment === "RIGHT"
        ? areaEnd - widthMm
        : areaStart + (areaEnd - areaStart - widthMm) / 2;

  return {
    leftMm,
    topMm: input.marginTopMm,
    widthMm,
    heightMm,
    titleTopMm: input.marginTopMm + heightMm + input.gapBottomMm,
  };
}