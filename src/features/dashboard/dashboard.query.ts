import "server-only";
import { prisma } from "@/server/db";
import { describeBastParties, newestFirst, toStatusCounts } from "./dashboard.utils";

const RECENT_DOCUMENT_LIMIT = 5;
const RECENT_ACTIVITY_LIMIT = 10;

export async function getStatusSummary() {
  const [po, bast] = await Promise.all([
    prisma.purchaseOrder.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.bastDocument.groupBy({ by: ["status"], _count: { _all: true } }),
  ]);

  return { po: toStatusCounts(po), bast: toStatusCounts(bast) };
}

export async function findRecentDocuments() {
  const common = { id: true, documentNumber: true, status: true, createdAt: true } as const;
  const latest = { orderBy: { createdAt: "desc" }, take: RECENT_DOCUMENT_LIMIT } as const;

  const [pos, basts] = await Promise.all([
    prisma.purchaseOrder.findMany({ ...latest, select: { ...common, partyName: true } }),
    prisma.bastDocument.findMany({
      ...latest,
      select: { ...common, companySide: true, handoverName: true, receiverName: true },
    }),
  ]);

  return newestFirst(
    [
      ...pos.map((po) => ({
        ...po,
        kind: "PO",
        href: `/purchase-orders/${po.id}`,
        party: po.partyName,
      })),
      ...basts.map((bast) => ({
        ...bast,
        kind: "BAST",
        href: `/bast/${bast.id}`,
        party: describeBastParties(bast),
      })),
    ],
    RECENT_DOCUMENT_LIMIT,
  );
}

export async function findRecentActivities() {
  const logs = await prisma.auditLog.findMany({
    where: {
      OR: [
        { entityType: { in: ["PurchaseOrder", "BastDocument"] } },
        { action: { startsWith: "auth." } },
      ],
    },
    select: {
      id: true,
      action: true,
      entityId: true,
      metadata: true,
      createdAt: true,
      user: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
    take: RECENT_ACTIVITY_LIMIT,
  });

  const ids = logs.flatMap((log) => (log.entityId ? [log.entityId] : []));
  const query = { where: { id: { in: ids } }, select: { id: true, documentNumber: true } };
  const [pos, basts] = await Promise.all([
    prisma.purchaseOrder.findMany(query),
    prisma.bastDocument.findMany(query),
  ]);

  const documents = new Map<string, { href: string; label: string }>([
    ...pos.map(
      (po) =>
        [po.id, { href: `/purchase-orders/${po.id}`, label: po.documentNumber ?? "Draft PO" }] as const,
    ),
    ...basts.map(
      (bast) =>
        [bast.id, { href: `/bast/${bast.id}`, label: bast.documentNumber ?? "Draft BAST" }] as const,
    ),
  ]);

  return logs.map(({ entityId, ...log }) => ({
    ...log,
    document: (entityId && documents.get(entityId)) || null,
  }));
}