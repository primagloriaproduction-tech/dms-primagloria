import { randomUUID } from "node:crypto";
import type { PrismaClient } from "@/generated/prisma/client";
import { ConflictError, NotFoundError } from "@/server/errors";
import { formatDocumentNumber, getPeriodKey, type PeriodParts } from "../document-number";
import type { DocumentTypeValue } from "../numbering.constants";

// Sengaja tanpa "server-only" dan tanpa prisma global: klien disuntikkan agar ikut
// transaksi pemanggil dan bisa dites terhadap database tes.
type AllocatorDb = Pick<PrismaClient, "$queryRaw" | "numberingConfig">;

export type AllocatedNumber = {
  documentNumber: string;
  sequence: number;
  periodKey: string;
};

type AllocateParams = {
  documentType: DocumentTypeValue;
  period: PeriodParts;
  /** Memeriksa apakah nomor sudah dipakai dokumen lain, mis. nomor manual. */
  isNumberTaken: (documentNumber: string) => Promise<boolean>;
  maxAttempts?: number;
};

const DEFAULT_MAX_ATTEMPTS = 100;

/**
 * Satu perintah atomik. Baris urutan terkunci sampai transaksi pemanggil selesai,
 * jadi alokasi paralel diurutkan oleh database. Jika transaksi dibatalkan, kenaikan ikut batal.
 */
async function incrementSequence(
  db: AllocatorDb,
  documentType: DocumentTypeValue,
  periodKey: string,
): Promise<number> {
  const rows = await db.$queryRaw<{ lastValue: number }[]>`
    INSERT INTO "DocumentSequence" (id, "documentType", "periodKey", "lastValue")
    VALUES (${randomUUID()}, ${documentType}::"DocumentType", ${periodKey}, 1)
    ON CONFLICT ("documentType", "periodKey")
    DO UPDATE SET "lastValue" = "DocumentSequence"."lastValue" + 1
    RETURNING "lastValue"`;

  return rows[0].lastValue;
}

/** Harus dipanggil di dalam transaksi pemanggil (kirim klien transaksi sebagai `db`). */
export async function allocateDocumentNumber(
  db: AllocatorDb,
  { documentType, period, isNumberTaken, maxAttempts = DEFAULT_MAX_ATTEMPTS }: AllocateParams,
): Promise<AllocatedNumber> {
  const config = await db.numberingConfig.findUnique({ where: { documentType } });
  if (!config) throw new NotFoundError("Konfigurasi penomoran belum diinisialisasi.");

  const periodKey = getPeriodKey(config.resetPolicy, period);
  const format = { template: config.formatTemplate, prefix: config.prefix, padding: config.padding };

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const sequence = await incrementSequence(db, documentType, periodKey);
    const documentNumber = formatDocumentNumber(format, { ...period, sequence });

    if (!(await isNumberTaken(documentNumber))) {
      return { documentNumber, sequence, periodKey };
    }
  }

  throw new ConflictError(
    "Tidak menemukan nomor dokumen yang masih kosong. Periksa format penomoran dan nomor manual yang sudah dipakai.",
  );
}