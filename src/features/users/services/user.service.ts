import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import { getPagination } from "@/lib/pagination";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { prisma } from "@/server/db";
import { isUniqueViolation } from "@/server/db-errors";
import { ForbiddenError, NotFoundError, ValidationError } from "@/server/errors";
import {
  countUsers,
  deleteSessionsOfUser,
  findCredentialPasswordHash,
  findUserById,
  findUserIdByEmail,
  findUsers,
  insertUserWithCredential,
  setCredentialPassword,
  updateUserActive,
} from "../repositories/user.repository";
import type {
  ChangePasswordInput,
  CreateUserInput,
  ResetPasswordInput,
} from "../schemas/user.schema";

function emailTakenError() {
  return new ValidationError("Email sudah terdaftar.", { email: ["Email sudah terdaftar."] });
}

async function getUserOrThrow(id: string) {
  const user = await findUserById(id);
  if (!user) throw new NotFoundError("Pengguna tidak ditemukan.");
  return user;
}

export async function listUsers(requestedPage: number) {
  const total = await countUsers();
  const pagination = getPagination(total, requestedPage);
  const items = await findUsers(pagination);
  return { items, pagination };
}

export function findUser(id: string) {
  return findUserById(id);
}

export async function createUser(actorId: string, input: CreateUserInput) {
  if (await findUserIdByEmail(input.email)) throw emailTakenError();

  const passwordHash = await hashPassword(input.password); // di luar transaksi: CPU-intensif

  try {
    return await prisma.$transaction(async (tx) => {
      const user = await insertUserWithCredential(
        { name: input.name, email: input.email },
        passwordHash,
        tx,
      );
      await recordAudit(
        {
          userId: actorId,
          action: "user.create",
          entityType: "User",
          entityId: user.id,
          metadata: { email: user.email },
        },
        tx,
      );
      return { id: user.id };
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw emailTakenError(); // balapan dua pembuatan sekaligus
    throw error;
  }
}

export async function setUserActive(actorId: string, targetId: string, isActive: boolean) {
  const target = await getUserOrThrow(targetId);
  if (target.isActive === isActive) return;

  // Aturan ini juga menjamin selalu ada minimal satu admin aktif (pelaku sendiri).
  if (!isActive && actorId === targetId) {
    throw new ForbiddenError("Anda tidak dapat menonaktifkan akun Anda sendiri.");
  }

  await prisma.$transaction(async (tx) => {
    await updateUserActive(targetId, isActive, tx);
    const revokedSessions = isActive ? 0 : await deleteSessionsOfUser(targetId, tx);

    await recordAudit(
      {
        userId: actorId,
        action: isActive ? "user.activate" : "user.deactivate",
        entityType: "User",
        entityId: targetId,
        metadata: { email: target.email, revokedSessions },
      },
      tx,
    );
  });
}

export async function resetUserPassword(
  actorId: string,
  targetId: string,
  input: ResetPasswordInput,
) {
  if (actorId === targetId) {
    throw new ForbiddenError("Gunakan menu Ubah Password untuk akun Anda sendiri.");
  }
  const target = await getUserOrThrow(targetId);
  const passwordHash = await hashPassword(input.newPassword);

  await prisma.$transaction(async (tx) => {
    await setCredentialPassword(targetId, passwordHash, tx);
    const revokedSessions = await deleteSessionsOfUser(targetId, tx);

    await recordAudit(
      {
        userId: actorId,
        action: "user.password.reset",
        entityType: "User",
        entityId: targetId,
        metadata: { email: target.email, revokedSessions },
      },
      tx,
    );
  });
}

export async function changeOwnPassword(userId: string, input: ChangePasswordInput) {
  const currentHash = await findCredentialPasswordHash(userId);
  const isCurrentValid =
    currentHash !== null && (await verifyPassword(currentHash, input.currentPassword));

  if (!isCurrentValid) {
    throw new ValidationError("Password saat ini salah.", {
      currentPassword: ["Password saat ini salah."],
    });
  }

  const passwordHash = await hashPassword(input.newPassword);

  await prisma.$transaction(async (tx) => {
    await setCredentialPassword(userId, passwordHash, tx);
    const revokedSessions = await deleteSessionsOfUser(userId, tx); // termasuk sesi ini

    await recordAudit(
      {
        userId,
        action: "user.password.change",
        entityType: "User",
        entityId: userId,
        metadata: { revokedSessions },
      },
      tx,
    );
  });
}