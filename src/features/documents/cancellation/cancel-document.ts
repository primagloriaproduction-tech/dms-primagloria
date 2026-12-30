import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { ConflictError } from "@/server/errors";

type Params = {
  userId: string;
  id: string;
  reason: string;
  entityType: string;
  auditPrefix: string;
  /** Hanya boleh mengubah dokumen berstatus ISSUED. Mengembalikan jumlah baris. */
  markCancelled: (tx: Prisma.TransactionClient) => Promise<number>;
};

export async function cancelDocument(params: Params): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if ((await params.markCancelled(tx)) === 0) {
      throw new ConflictError("Hanya dokumen terbit yang dapat dibatalkan.");
    }

    await recordAudit(
      {
        userId: params.userId,
        action: `${params.auditPrefix}.cancel`,
        entityType: params.entityType,
        entityId: params.id,
        metadata: { reason: params.reason },
      },
      tx,
    );
  });
}