import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError, NotFoundError } from "@/server/errors";
import { findBastById } from "../repositories/bast.repository";

type Source = NonNullable<Awaited<ReturnType<typeof findBastById>>>;

const toJson = (value: Prisma.JsonValue) => (value ?? undefined) as Prisma.InputJsonValue | undefined;

function toDraftCopy(source: Source, userId: string): Prisma.BastDocumentUncheckedCreateInput {
  return {
    type: source.type,
    documentDate: source.documentDate,
    location: source.location,
    statement: source.statement,
    notes: source.notes,
    companySide: source.companySide,
    handoverPartyId: source.handoverPartyId,
    handoverSnapshot: source.handoverSnapshot as Prisma.InputJsonValue,
    handoverName: source.handoverName,
    handoverSignerName: source.handoverSignerName,
    handoverSignerTitle: source.handoverSignerTitle,
    receiverPartyId: source.receiverPartyId,
    receiverSnapshot: source.receiverSnapshot as Prisma.InputJsonValue,
    receiverName: source.receiverName,
    receiverSignerName: source.receiverSignerName,
    receiverSignerTitle: source.receiverSignerTitle,
    typeDetails: toJson(source.typeDetails),
    referenceFields: toJson(source.referenceFields),
    letterheadId: source.letterheadId,
    replacesId: source.id,
    createdById: userId,
    items: {
      create: source.items.map(({ id: _id, bastDocumentId: _parentId, attributes, ...item }) => ({
        ...item,
        attributes: toJson(attributes),
      })),
    },
  };
}

export async function createBastReplacement(userId: string, sourceId: string) {
  const source = await findBastById(sourceId);
  if (!source) throw new NotFoundError("BAST tidak ditemukan.");
  if (source.status !== "CANCELLED") {
    throw new ConflictError("Pengganti hanya dapat dibuat dari dokumen yang dibatalkan.");
  }

  try {
    return await prisma.$transaction(async (tx) => {
      const draft = await tx.bastDocument.create({ data: toDraftCopy(source, userId) });
      await recordAudit(
        {
          userId,
          action: "bast.replacement.create",
          entityType: "BastDocument",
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