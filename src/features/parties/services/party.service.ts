import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import { diffFields } from "@/lib/diff";
import { getPagination } from "@/lib/pagination";
import { collapseWhitespace } from "@/lib/text";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { SIMILAR_NAME_MIN_LENGTH } from "../party.constants";
import type { PartyFilters } from "../party.filters";
import { toPartyValues } from "../party.mapper";
import type { PartyOption, PartyWithRoles, VendorOption } from "../party.types";
import {
  countParties,
  findActiveVendors,
  findParties,
  findPartiesByNameLike,
  findActiveParties,
  findPartyById,
  insertParty,
  replaceParty,
  updatePartyActive,
} from "../repositories/party.repository";
import type { PartyInput } from "../schemas/party.schema";

const TRACKED_FIELDS = [
  "name",
  "address",
  "phone",
  "email",
  "taxNumber",
  "contactName",
  "notes",
  "roles",
] as const;

// Role dibandingkan sebagai satu string terurut agar bisa masuk diff audit.
function rolesKey(roles: readonly string[]): string {
  return [...roles].sort().join(",");
}

function toTrackedState(party: PartyWithRoles) {
  return {
    name: party.name,
    address: party.address,
    phone: party.phone,
    email: party.email,
    taxNumber: party.taxNumber,
    contactName: party.contactName,
    notes: party.notes,
    roles: rolesKey(party.roles.map(({ role }) => role)),
  };
}

async function getPartyOrThrow(id: string) {
  const party = await findPartyById(id);
  if (!party) throw new NotFoundError("Data vendor/customer tidak ditemukan.");
  return party;
}

export async function listParties(filters: PartyFilters, requestedPage: number) {
  const total = await countParties(filters);
  const pagination = getPagination(total, requestedPage);
  const items = await findParties(filters, pagination);
  return { items, pagination };
}

export function findParty(id: string) {
  return findPartyById(id);
}

export async function findSimilarParties(name: string, excludeId?: string) {
  const normalized = collapseWhitespace(name);
  if (normalized.length < SIMILAR_NAME_MIN_LENGTH) return [];
  return findPartiesByNameLike(normalized, excludeId, 5);
}

export async function createParty(userId: string, input: PartyInput) {
  const values = toPartyValues(input);

  return prisma.$transaction(async (tx) => {
    const party = await insertParty(values, input.roles, tx);
    await recordAudit(
      {
        userId,
        action: "party.create",
        entityType: "Party",
        entityId: party.id,
        metadata: { name: party.name, roles: rolesKey(input.roles) },
      },
      tx,
    );
    return { id: party.id };
  });
}

export async function updateParty(userId: string, id: string, input: PartyInput) {
  const current = await getPartyOrThrow(id);
  const values = toPartyValues(input);

  const before = toTrackedState(current);
  const after = { ...values, roles: rolesKey(input.roles) };
  const changes = diffFields(before, after, TRACKED_FIELDS);
  if (Object.keys(changes).length === 0) return;

  await prisma.$transaction(async (tx) => {
    await replaceParty(id, values, input.roles, tx);
    await recordAudit(
      { userId, action: "party.update", entityType: "Party", entityId: id, metadata: { changes } },
      tx,
    );
  });
}

export async function setPartyActive(userId: string, id: string, isActive: boolean) {
  const current = await getPartyOrThrow(id);
  if (current.isActive === isActive) return;

  await prisma.$transaction(async (tx) => {
    await updatePartyActive(id, isActive, tx);
    await recordAudit(
      {
        userId,
        action: isActive ? "party.activate" : "party.deactivate",
        entityType: "Party",
        entityId: id,
        metadata: { name: current.name },
      },
      tx,
    );
  });
}

const VENDOR_SEARCH_LIMIT = 10;

export function searchVendors(query: string): Promise<VendorOption[]> {
  return findActiveVendors(collapseWhitespace(query).slice(0, 100), VENDOR_SEARCH_LIMIT);
}

export function searchParties(query: string): Promise<PartyOption[]> {
  return findActiveParties(collapseWhitespace(query).slice(0, 100), VENDOR_SEARCH_LIMIT);
}