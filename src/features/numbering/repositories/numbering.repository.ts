import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { DocumentTypeValue } from "../numbering.constants";
import type { NumberingConfigInput } from "../schemas/numbering.schema";

type Db = Pick<PrismaClient, "numberingConfig">;

export function findAllNumberingConfigs() {
  return prisma.numberingConfig.findMany();
}

export function findNumberingConfig(documentType: DocumentTypeValue, db: Db = prisma) {
  return db.numberingConfig.findUnique({ where: { documentType } });
}

export function saveNumberingConfig(
  documentType: DocumentTypeValue,
  values: NumberingConfigInput,
  db: Db = prisma,
) {
  return db.numberingConfig.update({ where: { documentType }, data: values });
}