import "server-only";
import type { PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";

type Db = Pick<PrismaClient, "user" | "account" | "session">;

const CREDENTIAL_PROVIDER = "credential";

const LIST_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
} as const;

export function countUsers() {
  return prisma.user.count();
}

export function findUsers(page: { skip: number; take: number }) {
  return prisma.user.findMany({
    select: LIST_SELECT,
    orderBy: { createdAt: "asc" },
    skip: page.skip,
    take: page.take,
  });
}

export function findUserById(id: string, db: Db = prisma) {
  return db.user.findUnique({ where: { id }, select: LIST_SELECT });
}

export function findUserIdByEmail(email: string) {
  return prisma.user.findUnique({ where: { email }, select: { id: true } });
}

export async function findCredentialPasswordHash(userId: string): Promise<string | null> {
  const account = await prisma.account.findFirst({
    where: { userId, providerId: CREDENTIAL_PROVIDER },
    select: { password: true },
  });
  return account?.password ?? null;
}

export async function insertUserWithCredential(
  values: { name: string; email: string },
  passwordHash: string,
  db: Db = prisma,
) {
  const user = await db.user.create({
    data: { ...values, emailVerified: true, role: "ADMIN", isActive: true },
  });
  await db.account.create({
    data: {
      accountId: user.id,
      providerId: CREDENTIAL_PROVIDER,
      userId: user.id,
      password: passwordHash,
    },
  });
  return user;
}

export async function setCredentialPassword(userId: string, passwordHash: string, db: Db = prisma) {
  const { count } = await db.account.updateMany({
    where: { userId, providerId: CREDENTIAL_PROVIDER },
    data: { password: passwordHash },
  });

  if (count === 0) {
    await db.account.create({
      data: {
        accountId: userId,
        providerId: CREDENTIAL_PROVIDER,
        userId,
        password: passwordHash,
      },
    });
  }
}

export function updateUserActive(id: string, isActive: boolean, db: Db = prisma) {
  return db.user.update({ where: { id }, data: { isActive } });
}

/** Mengembalikan jumlah sesi yang dicabut. */
export async function deleteSessionsOfUser(userId: string, db: Db = prisma): Promise<number> {
  const { count } = await db.session.deleteMany({ where: { userId } });
  return count;
}