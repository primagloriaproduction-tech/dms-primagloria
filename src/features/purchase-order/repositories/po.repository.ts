import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { PoHeaderData, PoIssueData, PoItemRow } from "../po.types";

type Db = Pick<PrismaClient, "purchaseOrder" | "purchaseOrderItem" | "documentFile">;

export function insertPurchaseOrder(
  header: PoHeaderData,
  items: PoItemRow[],
  createdById: string,
  db: Db = prisma,
) {
  return db.purchaseOrder.create({
    data: { ...header, createdById, items: { create: items } },
  });
}

export function findPurchaseOrderById(id: string, db: Db = prisma) {
  return db.purchaseOrder.findUnique({
    where: { id },
    include: { items: { orderBy: { lineNo: "asc" } } },
  });
}

export function findPurchaseOrderIdByNumber(documentNumber: string, db: Db = prisma) {
  return db.purchaseOrder.findUnique({ where: { documentNumber }, select: { id: true } });
}

/** Penguncian versi: hanya berhasil jika versi cocok dan masih DRAFT. Mengembalikan jumlah baris. */
export async function updateDraftHeader(
  id: string,
  expectedVersion: number,
  header: PoHeaderData,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.purchaseOrder.updateMany({
    where: { id, version: expectedVersion, status: "DRAFT" },
    data: { ...header, version: { increment: 1 } },
  });
  return count;
}

export async function replaceItems(id: string, items: PoItemRow[], db: Db = prisma) {
  await db.purchaseOrderItem.deleteMany({ where: { purchaseOrderId: id } });
  await db.purchaseOrderItem.createMany({
    data: items.map((item) => ({ ...item, purchaseOrderId: id })),
  });
}

export async function deleteDraftById(id: string, db: Db = prisma): Promise<number> {
  const { count } = await db.purchaseOrder.deleteMany({ where: { id, status: "DRAFT" } });
  return count;
}

export function countPurchaseOrders(where: Prisma.PurchaseOrderWhereInput = {}, db: Db = prisma) {
  return db.purchaseOrder.count({ where });
}

export function findPurchaseOrderList(
  page: { skip: number; take: number },
  where: Prisma.PurchaseOrderWhereInput = {},
  db: Db = prisma,
) {
  return db.purchaseOrder.findMany({
    where,
    select: {
      id: true,
      type: true,
      status: true,
      documentNumber: true,
      documentDate: true,
      partyName: true,
      grandTotal: true,
    },
    orderBy: { createdAt: "desc" },
    skip: page.skip,
    take: page.take,
  });
}

/** Klaim draft untuk diterbitkan. Hanya berhasil jika versi cocok dan masih DRAFT. Mengembalikan jumlah baris. */
export async function claimDraftForIssuing(
  id: string,
  expectedVersion: number,
  data: PoIssueData,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.purchaseOrder.updateMany({
    where: { id, version: expectedVersion, status: "DRAFT" },
    data: { ...data, status: "ISSUING", version: { increment: 1 } },
  });
  return count;
}

/** Klaim ulang dokumen yang macet: hanya berhasil bila belum ada yang mengklaimnya lebih dulu. */
export async function claimStaleIssuing(
  id: string,
  previousStartedAt: Date | null,
  now: Date,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.purchaseOrder.updateMany({
    where: { id, status: "ISSUING", issuingStartedAt: previousStartedAt },
    data: { issuingStartedAt: now },
  });
  return count;
}

export async function markIssued(
  id: string,
  issuedById: string,
  issuedAt: Date,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.purchaseOrder.updateMany({
    where: { id, status: "ISSUING" },
    data: { status: "ISSUED", issuedAt, issuedById },
  });
  return count;
}

/** Nomor dokumen sengaja tidak dikosongkan: percobaan ulang memakai nomor yang sama. */
export async function revertIssuingToDraft(id: string, db: Db = prisma): Promise<number> {
  const { count } = await db.purchaseOrder.updateMany({
    where: { id, status: "ISSUING" },
    data: { status: "DRAFT", issuingStartedAt: null, version: { increment: 1 } },
  });
  return count;
}

export function insertDocumentFile(
  data: { purchaseOrderId: string; storageKey: string; sizeBytes: number; sha256: string },
  db: Db = prisma,
) {
  return db.documentFile.create({ data });
}

export function findIssuedPdfFile(purchaseOrderId: string, db: Db = prisma) {
  return db.documentFile.findFirst({ where: { purchaseOrderId, kind: "ISSUED_PDF" } });
}

export function findDocumentFileByKey(storageKey: string, db: Db = prisma) {
  return db.documentFile.findUnique({ where: { storageKey } });
}

export function findPurchaseOrderDetail(id: string, db: Db = prisma) {
  return db.purchaseOrder.findUnique({
    where: { id },
    include: {
      items: { orderBy: { lineNo: "asc" } },
      createdBy: { select: { name: true } },
      replaces: { select: { id: true, documentNumber: true } },
      replacedBy: { select: { id: true, documentNumber: true } },
    },
  });
}

export async function markCancelled(
  id: string,
  cancelledById: string,
  cancelReason: string,
  db: Db = prisma,
): Promise<number> {
  const { count } = await db.purchaseOrder.updateMany({
    where: { id, status: "ISSUED" },
    data: { status: "CANCELLED", cancelledAt: new Date(), cancelledById, cancelReason },
  });
  return count;
}