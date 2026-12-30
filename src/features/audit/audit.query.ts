import "server-only";
import { prisma } from "@/server/db";

const HISTORY_LIMIT = 50;

export function findEntityHistory(entityType: "PurchaseOrder" | "BastDocument", entityId: string) {
  return prisma.auditLog.findMany({
    where: { entityType, entityId },
    select: {
      id: true,
      action: true,
      metadata: true,
      createdAt: true,
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: HISTORY_LIMIT,
  });
}