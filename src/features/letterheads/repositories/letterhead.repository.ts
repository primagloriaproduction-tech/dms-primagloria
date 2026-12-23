import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { LetterheadAlignmentValue, LetterheadScopeValue } from "../letterhead.constants";

type Db = Pick<PrismaClient, "bastLetterhead">;

const WITH_USAGE = { _count: { select: { basts: true } } } as const;

export type LetterheadInsertData = {
  name: string;
  scope: LetterheadScopeValue;
  storageKey: string;
  mimeType: string;
  fileSizeBytes: number;
  widthPx: number;
  heightPx: number;
  sha256: string;
  isDefault: boolean;
  createdById: string;
};

export type LetterheadUpdateData = {
  name?: string;
  widthMm?: string;
  alignment?: LetterheadAlignmentValue;
  marginTopMm?: string;
  gapBottomMm?: string;
  isActive?: boolean;
  isDefault?: boolean;
};

export function insertLetterhead(data: LetterheadInsertData, db: Db = prisma) {
  return db.bastLetterhead.create({ data });
}

export function findLetterheadById(id: string, db: Db = prisma) {
  return db.bastLetterhead.findUnique({ where: { id }, include: WITH_USAGE });
}

/** Library saja (scope LIBRARY), default dan nama sebagai urutan. */
export function findLibraryLetterheads(includeInactive: boolean, db: Db = prisma) {
  return db.bastLetterhead.findMany({
    where: { scope: "LIBRARY", ...(includeInactive ? {} : { isActive: true }) },
    include: WITH_USAGE,
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
}

export function updateLetterhead(id: string, data: LetterheadUpdateData, db: Db = prisma) {
  return db.bastLetterhead.update({ where: { id }, data, include: WITH_USAGE });
}

/** Melepas status default dari kop library lain, sebelum menetapkan default baru. */
export function clearDefaultExcept(exceptId: string | null, db: Db = prisma) {
  return db.bastLetterhead.updateMany({
    where: { isDefault: true, scope: "LIBRARY", ...(exceptId ? { id: { not: exceptId } } : {}) },
    data: { isDefault: false },
  });
}

export function deleteLetterheadById(id: string, db: Db = prisma) {
  return db.bastLetterhead.delete({ where: { id } });
}