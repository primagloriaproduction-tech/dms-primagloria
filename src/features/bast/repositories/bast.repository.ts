import "server-only";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { BastHeaderData, BastItemRow } from "../bast.types";

type Db = Pick<PrismaClient, "bastDocument" | "bastItem">;

// Kolom JSON opsional: saat membuat cukup dikosongkan (undefined), saat mengubah harus
// dihapus secara eksplisit dengan Prisma.DbNull.
const toUndefined = <T>(value: T | null): T | undefined => value ?? undefined;
const toDbNull = (value: Prisma.InputJsonValue | null) => value ?? Prisma.DbNull;

function toItemData(item: BastItemRow) {
  return { ...item, attributes: toUndefined(item.attributes) };
}

export function insertBast(
  header: BastHeaderData,
  items: BastItemRow[],
  createdById: string,
  db: Db = prisma,
) {
  return db.bastDocument.create({
    data: {
      ...header,
      typeDetails: toUndefined(header.typeDetails),
      referenceFields: toUndefined(header.referenceFields),
      createdById,
      items: { create: items.map(toItemData) },
    },
  });
}

export function findBastById(id: string, db: Db = prisma) {
  return db.bastDocument.findUnique({
    where: { id },
    include: { items: { orderBy: { lineNo: "asc" } } },
  });
}

export function findBastIdByNumber(documentNumber: string, db: Db = prisma) {
  return db.bastDocument.findUnique({ where: { documentNumber }, select: { id: true } });
}

/** Penguncian versi: hanya berhasil jika versi cocok dan masih DRAFT. Mengembalikan jumlah baris. */
export async function updateBastDraftHeader(
  id: string,
  expectedVersion: number,
  header: BastHeaderData,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.bastDocument.updateMany({
    where: { id, version: expectedVersion, status: "DRAFT" },
    data: {
      ...header,
      typeDetails: toDbNull(header.typeDetails),
      referenceFields: toDbNull(header.referenceFields),
      version: { increment: 1 },
    },
  });
  return count;
}

export async function replaceBastItems(id: string, items: BastItemRow[], db: Db = prisma) {
  await db.bastItem.deleteMany({ where: { bastDocumentId: id } });
  await db.bastItem.createMany({
    data: items.map((item) => ({ ...toItemData(item), bastDocumentId: id })),
  });
}

export async function deleteBastDraftById(id: string, db: Db = prisma): Promise<number> {
  const { count } = await db.bastDocument.deleteMany({ where: { id, status: "DRAFT" } });
  return count;
}

export function countBasts(db: Db = prisma) {
  return db.bastDocument.count();
}

export function findBastList(page: { skip: number; take: number }, db: Db = prisma) {
  return db.bastDocument.findMany({
    select: {
      id: true,
      type: true,
      status: true,
      documentNumber: true,
      documentDate: true,
      handoverName: true,
      receiverName: true,
    },
    orderBy: { createdAt: "desc" },
    skip: page.skip,
    take: page.take,
  });
}