import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { COMPANY_PROFILE_ID } from "../company.constants";
import type { CompanyProfileValues } from "../company.types";

type Db = Pick<PrismaClient, "companyProfile">;

export function findCompanyProfile(db: Db = prisma) {
  return db.companyProfile.findUnique({ where: { id: COMPANY_PROFILE_ID } });
}

export function saveCompanyProfile(data: CompanyProfileValues, userId: string, db: Db = prisma) {
  return db.companyProfile.update({
    where: { id: COMPANY_PROFILE_ID },
    data: { ...data, updatedById: userId },
  });
}

export function saveCompanyLogo(
  storageKey: string,
  mimeType: string,
  userId: string,
  db: Db = prisma,
) {
  return db.companyProfile.update({
    where: { id: COMPANY_PROFILE_ID },
    data: { logoStorageKey: storageKey, logoMimeType: mimeType, updatedById: userId },
  });
}