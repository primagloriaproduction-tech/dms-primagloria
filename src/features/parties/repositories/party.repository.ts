import "server-only";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import type { PartyFilters } from "../party.filters";
import type { PartyRoleValue } from "../party.constants";
import type { PartyValues } from "../party.types";

type Db = Pick<PrismaClient, "party" | "partyRole">;

function buildWhere({ search, role, status }: PartyFilters): Prisma.PartyWhereInput {
  const where: Prisma.PartyWhereInput = {};

  if (status !== "all") where.isActive = status === "active";
  if (role) where.roles = { some: { role } };
  if (search) {
    where.OR = [
      { name: { contains: search, mode: "insensitive" } },
      { contactName: { contains: search, mode: "insensitive" } },
      { email: { contains: search, mode: "insensitive" } },
      { taxNumber: { contains: search, mode: "insensitive" } },
    ];
  }
  return where;
}

export function countParties(filters: PartyFilters) {
  return prisma.party.count({ where: buildWhere(filters) });
}

export function findParties(filters: PartyFilters, page: { skip: number; take: number }) {
  return prisma.party.findMany({
    where: buildWhere(filters),
    include: { roles: true },
    orderBy: { name: "asc" },
    skip: page.skip,
    take: page.take,
  });
}

export function findPartyById(id: string, db: Db = prisma) {
  return db.party.findUnique({ where: { id }, include: { roles: true } });
}

export function findPartiesByNameLike(name: string, excludeId: string | undefined, limit: number) {
  return prisma.party.findMany({
    where: {
      name: { contains: name, mode: "insensitive" },
      ...(excludeId && { id: { not: excludeId } }),
    },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
    take: limit,
  });
}

const OPTION_SELECT = {
  id: true,
  name: true,
  address: true,
  phone: true,
  email: true,
  taxNumber: true,
  contactName: true,
} as const;

function withSearch(where: Prisma.PartyWhereInput, search: string): Prisma.PartyWhereInput {
  if (!search) return where;

  return {
    ...where,
    OR: [
      { name: { contains: search, mode: "insensitive" } },
      { contactName: { contains: search, mode: "insensitive" } },
      { taxNumber: { contains: search, mode: "insensitive" } },
    ],
  };
}

export function findActiveVendors(search: string, limit: number) {
  return prisma.party.findMany({
    where: withSearch({ isActive: true, roles: { some: { role: "VENDOR" } } }, search),
    select: OPTION_SELECT,
    orderBy: { name: "asc" },
    take: limit,
  });
}

/** Semua pihak aktif, apa pun rolenya. */
export function findActiveParties(search: string, limit: number) {
  return prisma.party.findMany({
    where: withSearch({ isActive: true }, search),
    select: OPTION_SELECT,
    orderBy: { name: "asc" },
    take: limit,
  });
}

export function insertParty(values: PartyValues, roles: PartyRoleValue[], db: Db = prisma) {
  return db.party.create({
    data: { ...values, roles: { create: roles.map((role) => ({ role })) } },
    include: { roles: true },
  });
}

export async function replaceParty(
  id: string,
  values: PartyValues,
  roles: PartyRoleValue[],
  db: Db = prisma,
) {
  // Hapus role lama dulu supaya tidak bentrok dengan primary key (partyId, role).
  await db.partyRole.deleteMany({ where: { partyId: id } });
  return db.party.update({
    where: { id },
    data: { ...values, roles: { create: roles.map((role) => ({ role })) } },
  });
}

export function updatePartyActive(id: string, isActive: boolean, db: Db = prisma) {
  return db.party.update({ where: { id }, data: { isActive } });
}