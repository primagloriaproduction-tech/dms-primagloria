import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";

export type AuditInput = {
  userId?: string | null;
  action: string; // contoh: "auth.login", "po.issue"
  entityType: string;
  entityId?: string | null;
  metadata?: Prisma.InputJsonValue;
  ipAddress?: string | null;
};

// `db` bisa diisi transaction client agar audit ikut satu transaksi dengan operasinya.
export async function recordAudit(
  input: AuditInput,
  db: Pick<PrismaClient, "auditLog"> = prisma,
) {
  await db.auditLog.create({
    data: {
      userId: input.userId ?? null,
      action: input.action,
      entityType: input.entityType,
      entityId: input.entityId ?? null,
      metadata: input.metadata,
      ipAddress: input.ipAddress ?? null,
    },
  });
}