export const LETTERHEAD_SCOPES = ["LIBRARY", "DOCUMENT_ONLY"] as const;
export type LetterheadScopeValue = (typeof LETTERHEAD_SCOPES)[number];

export const LETTERHEAD_ALIGNMENTS = ["LEFT", "CENTER", "RIGHT"] as const;
export type LetterheadAlignmentValue = (typeof LETTERHEAD_ALIGNMENTS)[number];

export const LETTERHEAD_ALIGNMENT_LABELS: Record<LetterheadAlignmentValue, string> = {
  LEFT: "Kiri",
  CENTER: "Tengah",
  RIGHT: "Kanan",
};

export const LETTERHEAD_MAX_BYTES = 5 * 1024 * 1024; // 5 MB (PRD 4.5)
export const LETTERHEAD_STORAGE_FOLDER = "letterheads";
export const ONE_OFF_LETTERHEAD_NAME = "Kop sekali pakai";

/** Batas teknis pengolahan gambar. Ubah di sini bila perlu. */
export const LETTERHEAD_IMAGE_LIMITS = {
  maxWidthPx: 2480, // setara lebar A4 pada 300 dpi (keputusan K-8)
  minWidthPx: 300,
  minHeightPx: 40,
  maxInputPixels: 40_000_000,
} as const;