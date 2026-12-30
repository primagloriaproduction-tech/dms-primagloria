import "server-only";
import { Prisma, type PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { BastHeaderData, BastItemRow, BastIssueData } from "../bast.types";

type Db = Pick<PrismaClient, "bastDocument" | "bastItem" | "documentFile">;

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

export function countBasts(where: Prisma.BastDocumentWhereInput = {}, db: Db = prisma) {
  return db.bastDocument.count({ where });
}

export function findBastList(
  page: { skip: number; take: number },
  where: Prisma.BastDocumentWhereInput = {},
  db: Db = prisma,
) {
  return db.bastDocument.findMany({
    where,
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

/** Klaim draft untuk diterbitkan. Hanya berhasil jika versi cocok dan masih DRAFT. */
export async function claimBastForIssuing(
  id: string,
  expectedVersion: number,
  data: BastIssueData,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.bastDocument.updateMany({
    where: { id, version: expectedVersion, status: "DRAFT" },
    data: { ...data, status: "ISSUING", version: { increment: 1 } },
  });
  return count;
}

export async function claimStaleBastIssuing(
  id: string,
  previousStartedAt: Date | null,
  now: Date,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.bastDocument.updateMany({
    where: { id, status: "ISSUING", issuingStartedAt: previousStartedAt },
    data: { issuingStartedAt: now },
  });
  return count;
}

export async function markBastIssued(
  id: string,
  issuedById: string,
  issuedAt: Date,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.bastDocument.updateMany({
    where: { id, status: "ISSUING" },
    data: { status: "ISSUED", issuedAt, issuedById },
  });
  return count;
}

/** Nomor dokumen tidak dikosongkan: percobaan ulang memakai nomor yang sama. */
export async function revertBastIssuingToDraft(id: string, db: Db = prisma): Promise<number> {
  const { count } = await db.bastDocument.updateMany({
    where: { id, status: "ISSUING" },
    data: { status: "DRAFT", issuingStartedAt: null, version: { increment: 1 } },
  });
  return count;
}

export function insertBastDocumentFile(
  data: { bastDocumentId: string; storageKey: string; sizeBytes: number; sha256: string },
  db: Db = prisma,
) {
  return db.documentFile.create({ data });
}

export function findIssuedBastPdfFile(bastDocumentId: string, db: Db = prisma) {
  return db.documentFile.findFirst({ where: { bastDocumentId, kind: "ISSUED_PDF" } });
}

export function findBastDetail(id: string, db: Db = prisma) {
  return db.bastDocument.findUnique({
    where: { id },
    include: {
      items: { orderBy: { lineNo: "asc" } },
      createdBy: { select: { name: true } },
      replaces: { select: { id: true, documentNumber: true } },
      replacedBy: { select: { id: true, documentNumber: true } },
    },
  });
}

export async function markBastCancelled(
  id: string,
  cancelledById: string,
  cancelReason: string,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.bastDocument.updateMany({
    where: { id, status: "ISSUED" },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancelledById, cancelReason },
  });
  return count;
}