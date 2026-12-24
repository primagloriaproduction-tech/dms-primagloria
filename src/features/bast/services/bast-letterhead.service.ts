import "server-only";
import { findLetterheadById } from "@/features/letterheads/repositories/letterhead.repository";
import { computeLetterheadPlacement } from "@/features/letterheads/letterhead.placement";
import { sha256Hex } from "@/lib/hash";
import { imageFormatFromMime } from "@/lib/pdf-image";
import { AppError, ValidationError } from "@/server/errors";
import { storage } from "@/server/storage";
import type { LetterheadSnapshot } from "../letterhead-snapshot";
import type { BastPdfLetterhead } from "../pdf/bast-pdf.types";

export async function buildLetterheadSnapshot(id: string): Promise<LetterheadSnapshot> {
  const row = await findLetterheadById(id);
  if (!row) throw new ValidationError("Kop surat tidak ditemukan.");

  return {
    storageKey: row.storageKey,
    mimeType: row.mimeType,
    sha256: row.sha256,
    widthMm: Number(row.widthMm.toFixed(2)),
    alignment: row.alignment,
    marginTopMm: Number(row.marginTopMm.toFixed(2)),
    gapBottomMm: Number(row.gapBottomMm.toFixed(2)),
    widthPx: row.widthPx,
    heightPx: row.heightPx,
  };
}

export async function loadPdfLetterhead(snapshot: LetterheadSnapshot): Promise<BastPdfLetterhead> {
  const data = await storage.get(snapshot.storageKey);
  const format = imageFormatFromMime(snapshot.mimeType);

  if (!data || !format || sha256Hex(data) !== snapshot.sha256) {
    throw new AppError("File kop surat hilang atau rusak.", "LETTERHEAD_FILE_MISSING");
  }
  return { data, format, placement: computeLetterheadPlacement(snapshot) };
}