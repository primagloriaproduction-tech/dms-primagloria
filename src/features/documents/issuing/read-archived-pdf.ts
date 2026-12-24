import "server-only";
import { sha256Hex } from "@/lib/hash";
import { AppError } from "@/server/errors";
import { storage } from "@/server/storage";

/** Membaca PDF final dari arsip dan memastikan isinya tidak berubah. */
export async function readArchivedPdf(
  file: { storageKey: string; sha256: string } | null,
): Promise<Buffer> {
  if (!file) throw new AppError("Arsip PDF dokumen ini tidak ditemukan.", "ARCHIVE_MISSING");

  const buffer = await storage.get(file.storageKey);
  if (!buffer) throw new AppError("File arsip PDF hilang dari penyimpanan.", "ARCHIVE_MISSING");
  if (sha256Hex(buffer) !== file.sha256) {
    throw new AppError("File arsip PDF tidak lolos pemeriksaan integritas.", "ARCHIVE_CORRUPT");
  }
  return buffer;
}