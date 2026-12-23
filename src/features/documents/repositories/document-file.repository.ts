import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";

type Db = Pick<PrismaClient, "documentFile">;

export function findDocumentFileByKey(storageKey: string, db: Db = prisma) {
  return db.documentFile.findUnique({ where: { storageKey } });
}