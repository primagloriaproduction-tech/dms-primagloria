import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError, NotFoundError } from "@/server/errors";
import { findPurchaseOrderById } from "../repositories/po.repository";

type Source = NonNullable<Awaited<ReturnType<typeof findPurchaseOrderById>>>;

/** Hanya isi dokumen yang disalin. Nomor, snapshot terbit, dan status dimulai dari awal. */
function toDraftCopy(source: Source, userId: string): Prisma.PurchaseOrderUncheckedCreateInput {
  return {
    type: source.type,
    documentDate: source.documentDate,
    reference: source.reference,
    deliveryDate: source.deliveryDate,
    currency: source.currency,
    terms: source.terms,
    notes: source.notes,
    partyId: source.partyId,
    partySnapshot: source.partySnapshot as Prisma.InputJsonValue,
    partyName: source.partyName,
    subtotal: source.subtotal,
    totalDiscount: source.totalDiscount,
    totalTax: source.totalTax,
    grandTotal: source.grandTotal,
    replacesId: source.id,
    createdById: userId,
    items: {
      create: source.items.map(({ id: _id, purchaseOrderId: _parentId, ...item }) => item),
    },
  };
}

export async function createPoReplacement(userId: string, sourceId: string) {
  const source = await findPurchaseOrderById(sourceId);
  if (!source) throw new NotFoundError("Purchase Order tidak ditemukan.");
  if (source.status !== "CANCELLED") {
    throw new ConflictError("Pengganti hanya dapat dibuat dari dokumen yang dibatalkan.");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const draft = await tx.purchaseOrder.create({ data: toDraftCopy(source, userId) });
      await recordAudit(
        {
          userId,
          action: "po.replacement.create",
          entityType: "PurchaseOrder",
          entityId: draft.id,
          metadata: { replacesId: source.id, replacedNumber: source.documentNumber },
        },
        tx,
      );
      return { id: draft.id };
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw new ConflictError("Dokumen ini sudah memiliki pengganti.");
    throw error;
  }
}