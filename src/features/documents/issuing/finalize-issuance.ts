import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import type { Prisma } from "@/generated/prisma/client";
import { sha256Hex } from "@/lib/hash";
import { prisma } from "@/server/db";
import { AppError, ConflictError, NotFoundError } from "@/server/errors";
import { buildStorageKey, storage } from "@/server/storage";
import { findDocumentFileByKey } from "../repositories/document-file.repository";
import { isIssuingStale } from "./issuing.rules";

type Tx = Prisma.TransactionClient;

export type StoredFile = { storageKey: string; sizeBytes: number; sha256: string };

/**
 * Bagian yang spesifik per jenis dokumen. Setiap dokumen (PO, BAST) menyediakan satu adapter,
 * sedangkan urutan langkah dan penanganan kegagalan dimiliki modul ini.
 */
export type IssuanceAdapter<TDoc> = {
  entityType: string; // mis. "PurchaseOrder"
  auditPrefix: string; // mis. "po" -> "po.issue", "po.issue.failed"
  storageFolder: string; // mis. "documents/purchase-orders"

  /** Memuat dokumen berstatus ISSUING yang sudah beku, atau null bila belum siap. */
  load(id: string): Promise<{ document: TDoc; documentNumber: string } | null>;
  render(document: TDoc): Promise<Buffer>;
  auditMetadata(document: TDoc): Prisma.InputJsonObject;

  // dijalankan di dalam transaksi akhir
  recordFile(tx: Tx, id: string, file: StoredFile): Promise<void>;
  markIssued(tx: Tx, id: string, userId: string, issuedAt: Date): Promise<number>;
  revertToDraft(tx: Tx, id: string): Promise<number>;

  // pemulihan dokumen macet
  getIssuingState(id: string): Promise<{ status: string; issuingStartedAt: Date | null } | null>;
  claimStale(id: string, previousStartedAt: Date | null, now: Date): Promise<number>;
};

function toIssueError(error: unknown): AppError {
  if (error instanceof AppError) return error;

  console.error("Penerbitan gagal:", error);
  return new AppError(
    "Gagal menerbitkan dokumen. Draft dikembalikan, silakan coba lagi.",
    "ISSUE_FAILED",
  );
}

async function rollbackIssuance<TDoc>(
  adapter: IssuanceAdapter<TDoc>,
  userId: string,
  id: string,
  storageKey: string | null,
  cause: unknown,
): Promise<void> {
  if (storageKey) {
    try {
      await storage.delete(storageKey);
    } catch (error) {
      console.error("Gagal membersihkan file PDF yatim:", storageKey, error);
    }
  }

  try {
    await prisma.$transaction(async (tx) => {
      await adapter.revertToDraft(tx, id);
      await recordAudit(
        {
          userId,
          action: `${adapter.auditPrefix}.issue.failed`,
          entityType: adapter.entityType,
          entityId: id,
          metadata: { reason: cause instanceof Error ? cause.message : "tidak diketahui" },
        },
        tx,
      );
    });
  } catch (error) {
    // Dokumen akan terdeteksi macet dan bisa dicoba terbitkan ulang.
    console.error("Gagal mengembalikan dokumen ke draft:", id, error);
  }
}

/**
 * Langkah 2 dan 3 penerbitan: render PDF, simpan ke arsip, lalu catat file dan tandai terbit dalam
 * satu transaksi. Jika gagal, file yatim dihapus dan dokumen kembali ke DRAFT dengan nomor tetap melekat.
 */
export async function finalizeIssuance<TDoc>(
  adapter: IssuanceAdapter<TDoc>,
  userId: string,
  id: string,
): Promise<{ documentNumber: string }> {
  let storageKey: string | null = null;
  let documentNumber: string | null = null;

  try {
    const loaded = await adapter.load(id);
    if (!loaded) throw new ConflictError("Dokumen tidak siap diterbitkan.");

    documentNumber = loaded.documentNumber;
    const issuedNumber = loaded.documentNumber;

    const pdf = await adapter.render(loaded.document);
    storageKey = buildStorageKey(adapter.storageFolder, "pdf");
    await storage.put(storageKey, pdf);

    const file: StoredFile = { storageKey, sizeBytes: pdf.length, sha256: sha256Hex(pdf) };

    await prisma.$transaction(async (tx) => {
      await adapter.recordFile(tx, id, file);

      const marked = await adapter.markIssued(tx, id, userId, new Date());
      if (marked === 0) throw new ConflictError("Status dokumen berubah saat penerbitan.");

      await recordAudit(
        {
          userId,
          action: `${adapter.auditPrefix}.issue`,
          entityType: adapter.entityType,
          entityId: id,
          metadata: { documentNumber: issuedNumber, ...adapter.auditMetadata(loaded.document), ...file },
        },
        tx,
      );
    });

    return { documentNumber: issuedNumber };
  } catch (error) {
    // Commit yang ambigu (mis. koneksi putus saat konfirmasi): jika file sudah tercatat, penerbitan berhasil.
    if (storageKey && documentNumber && (await findDocumentFileByKey(storageKey))) {
      return { documentNumber };
    }

    await rollbackIssuance(adapter, userId, id, storageKey, error);
    throw toIssueError(error);
  }
}

/** Melanjutkan langkah 2 dan 3 untuk dokumen yang macet di ISSUING (keputusan P-9). */
export async function retryIssuance<TDoc>(
  adapter: IssuanceAdapter<TDoc>,
  userId: string,
  id: string,
): Promise<{ documentNumber: string }> {
  const state = await adapter.getIssuingState(id);
  if (!state) throw new NotFoundError("Dokumen tidak ditemukan.");

  if (state.status !== "ISSUING") {
    throw new ConflictError("Dokumen tidak sedang dalam proses penerbitan.");
  }
  if (!isIssuingStale(state.issuingStartedAt, new Date())) {
    throw new ConflictError("Penerbitan masih berjalan. Tunggu beberapa menit sebelum mencoba ulang.");
  }

  const claimed = await adapter.claimStale(id, state.issuingStartedAt, new Date());
  if (claimed === 0) throw new ConflictError("Percobaan ulang sudah dijalankan pengguna lain.");

  return finalizeIssuance(adapter, userId, id);
}