import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import { toPartyValues } from "@/features/parties/party.mapper";
import { toPartySnapshot, type PartySnapshot } from "@/features/parties/party-snapshot";
import { findPartyById, insertParty } from "@/features/parties/repositories/party.repository";
import type { Prisma } from "@/generated/prisma/client";
import { formatDateOnly, parseDateOnly } from "@/lib/date-only";
import { diffFields } from "@/lib/diff";
import { collapseWhitespace, emptyToNull } from "@/lib/text";
import { prisma } from "@/server/db";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import {
  CalculationError,
  calculatePo,
  type CalcItemInput,
  type CalcResult,
} from "../calculation/calculate-po";
import { PO_CURRENCY } from "../po.constants";
import type { PoHeaderData, PoItemRow } from "../po.types";
import {
  deleteDraftById,
  findPurchaseOrderById,
  findPurchaseOrderIdByNumber,
  insertPurchaseOrder,
  replaceItems,
  updateDraftHeader,
} from "../repositories/po.repository";
import type { PoDraftInput, PoPartyInput } from "../schemas/po-draft.schema";
import { resolveDraftDocumentNumber } from "@/features/documents/draft-number";

type Tx = Prisma.TransactionClient;
type ResolvedVendor = { partyId: string | null; snapshot: PartySnapshot };
type PurchaseOrderRecord = NonNullable<Awaited<ReturnType<typeof findPurchaseOrderById>>>;

const TRACKED_FIELDS = [
  "type",
  "numberingMethod",
  "documentNumber",
  "documentDate",
  "reference",
  "deliveryDate",
  "terms",
  "notes",
  "partyName",
  "itemCount",
  "grandTotal",
] as const;

// ───────────── error ─────────────

const numberTakenError = () =>
  new ValidationError("Nomor dokumen sudah dipakai.", {
    documentNumber: ["Nomor dokumen sudah dipakai."],
  });

const vendorError = (message: string) => new ValidationError(message, { party: [message] });

// ───────────── pembangun data ─────────────

function toDate(value: string): Date {
  const date = parseDateOnly(value);
  if (!date) throw new ValidationError("Tanggal tidak valid.");
  return date;
}

export function calculateOrThrow(items: readonly CalcItemInput[]): CalcResult {
  try {
    return calculatePo(items);
  } catch (error) {
    if (error instanceof CalculationError) {
      throw new ValidationError(error.message, { items: [error.message] });
    }
    throw error;
  }
}

function buildHeader(
  input: PoDraftInput,
  vendor: ResolvedVendor,
  documentNumber: string | null,
  calculation: CalcResult,
): PoHeaderData {
  return {
    type: input.type,
    numberingMethod: input.numberingMethod,
    documentNumber,
    documentDate: toDate(input.documentDate),
    reference: emptyToNull(input.reference),
    deliveryDate: input.deliveryDate === "" ? null : toDate(input.deliveryDate),
    currency: PO_CURRENCY,
    terms: emptyToNull(input.terms),
    notes: emptyToNull(input.notes),
    partyId: vendor.partyId,
    partySnapshot: vendor.snapshot,
    partyName: vendor.snapshot.name,
    subtotal: calculation.subtotal,
    totalDiscount: calculation.totalDiscount,
    totalTax: calculation.totalTax,
    grandTotal: calculation.grandTotal,
  };
}

function buildItemRows(input: PoDraftInput, calculation: CalcResult): PoItemRow[] {
  return input.items.map((item, index) => ({
    lineNo: index + 1,
    name: collapseWhitespace(item.name),
    description: emptyToNull(item.description),
    quantity: item.quantity,
    unit: item.unit,
    unitPrice: item.unitPrice,
    discountType: item.discountType,
    discountValue: item.discountValue,
    taxRate: item.taxRate,
    ...calculation.items[index],
  }));
}

// ───────────── vendor ─────────────

export async function resolveMasterVendor(partyId: string, tx: Tx): Promise<ResolvedVendor> {
  const master = await findPartyById(partyId, tx);

  if (!master) throw vendorError("Vendor tidak ditemukan.");
  if (!master.isActive) throw vendorError("Vendor nonaktif tidak dapat dipilih.");
  if (!master.roles.some(({ role }) => role === "VENDOR")) {
    throw vendorError("Pihak ini tidak memiliki role Vendor.");
  }

  return { partyId: master.id, snapshot: toPartySnapshot(master) };
}

async function resolveNewVendor(
  party: Extract<PoPartyInput, { source: "NEW" }>,
  userId: string,
  tx: Tx,
): Promise<ResolvedVendor> {
  const values = toPartyValues({
    name: party.name,
    address: party.address,
    phone: party.phone,
    email: party.email,
    taxNumber: party.taxNumber,
    contactName: party.contactName,
    notes: "",
  });
  const snapshot = toPartySnapshot(values);

  if (!party.saveToMaster) return { partyId: null, snapshot };

  const created = await insertParty(values, ["VENDOR"], tx);
  await recordAudit(
    {
      userId,
      action: "party.create",
      entityType: "Party",
      entityId: created.id,
      metadata: { name: created.name, roles: "VENDOR", via: "purchase-order" },
    },
    tx,
  );
  return { partyId: created.id, snapshot };
}

function resolveVendor(party: PoPartyInput, userId: string, tx: Tx): Promise<ResolvedVendor> {
  return party.source === "MASTER"
    ? resolveMasterVendor(party.partyId, tx)
    : resolveNewVendor(party, userId, tx);
}

// ───────────── nomor dokumen ─────────────

async function assertNumberAvailable(documentNumber: string, selfId?: string) {
  const existing = await findPurchaseOrderIdByNumber(documentNumber);
  if (existing && existing.id !== selfId) throw numberTakenError();
}

// ───────────── audit ─────────────

function trackedFromHeader(header: PoHeaderData, itemCount: number) {
  return {
    type: header.type,
    numberingMethod: header.numberingMethod,
    documentNumber: header.documentNumber,
    documentDate: formatDateOnly(header.documentDate),
    reference: header.reference,
    deliveryDate: header.deliveryDate ? formatDateOnly(header.deliveryDate) : null,
    terms: header.terms,
    notes: header.notes,
    partyName: header.partyName,
    itemCount,
    grandTotal: header.grandTotal,
  };
}

function trackedFromRecord(po: PurchaseOrderRecord) {
  return {
    type: po.type,
    numberingMethod: po.numberingMethod,
    documentNumber: po.documentNumber,
    documentDate: formatDateOnly(po.documentDate),
    reference: po.reference,
    deliveryDate: po.deliveryDate ? formatDateOnly(po.deliveryDate) : null,
    terms: po.terms,
    notes: po.notes,
    partyName: po.partyName,
    itemCount: po.items.length,
    grandTotal: po.grandTotal.toFixed(2),
  };
}

// ───────────── use case ─────────────

async function getPurchaseOrderOrThrow(id: string) {
  const po = await findPurchaseOrderById(id);
  if (!po) throw new NotFoundError("Purchase Order tidak ditemukan.");
  return po;
}

function assertIsDraft(status: string, action: string) {
  if (status !== "DRAFT") throw new ConflictError(`Hanya draft yang dapat ${action}.`);
}

export function findPurchaseOrder(id: string) {
  return findPurchaseOrderById(id);
}

export async function createPoDraft(
  userId: string,
  input: PoDraftInput,
): Promise<{ id: string; version: number }> {
  const calculation = calculateOrThrow(input.items);
  const documentNumber = resolveDraftDocumentNumber(null, input);
  if (documentNumber) await assertNumberAvailable(documentNumber);

  try {
    return await prisma.$transaction(async (tx) => {
      const vendor = await resolveVendor(input.party, userId, tx);
      const header = buildHeader(input, vendor, documentNumber, calculation);
      const po = await insertPurchaseOrder(header, buildItemRows(input, calculation), userId, tx);

      await recordAudit(
        {
          userId,
          action: "po.create",
          entityType: "PurchaseOrder",
          entityId: po.id,
          metadata: {
            type: header.type,
            numberingMethod: header.numberingMethod,
            documentNumber: header.documentNumber,
            partyName: header.partyName,
            itemCount: input.items.length,
            grandTotal: header.grandTotal,
          },
        },
        tx,
      );
      return { id: po.id, version: po.version };
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw numberTakenError(); // dua draft berebut nomor manual yang sama
    throw error;
  }
}

export async function updatePoDraft(
  userId: string,
  id: string,
  expectedVersion: number,
  input: PoDraftInput,
): Promise<{ version: number }> {
  const current = await getPurchaseOrderOrThrow(id);
  assertIsDraft(current.status, "diubah");

  const calculation = calculateOrThrow(input.items);
  const documentNumber = resolveDraftDocumentNumber(current, input);
  if (documentNumber) await assertNumberAvailable(documentNumber, id);

  try {
    await prisma.$transaction(async (tx) => {
      const vendor = await resolveVendor(input.party, userId, tx);
      const header = buildHeader(input, vendor, documentNumber, calculation);

      const updated = await updateDraftHeader(id, expectedVersion, header, tx);
      if (updated === 0) {
        throw new ConflictError(
          "Draft sudah diubah pengguna lain atau statusnya berubah. Muat ulang halaman.",
        );
      }

      await replaceItems(id, buildItemRows(input, calculation), tx);

      const changes = diffFields(
        trackedFromRecord(current),
        trackedFromHeader(header, input.items.length),
        TRACKED_FIELDS,
      );
      await recordAudit(
        {
          userId,
          action: "po.update",
          entityType: "PurchaseOrder",
          entityId: id,
          metadata: { changes },
        },
        tx,
      );
    });
    return { version: expectedVersion + 1 }; // klaim versi berhasil, jadi versi baru pasti +1
  } catch (error) {
    if (isUniqueViolation(error)) throw numberTakenError();
    throw error;
  }
}

export async function deletePoDraft(userId: string, id: string): Promise<void> {
  const current = await getPurchaseOrderOrThrow(id);
  assertIsDraft(current.status, "dihapus");

  await prisma.$transaction(async (tx) => {
    const deleted = await deleteDraftById(id, tx);
    if (deleted === 0) {
      throw new ConflictError("Draft tidak dapat dihapus karena statusnya sudah berubah.");
    }

    await recordAudit(
      {
        userId,
        action: "po.delete",
        entityType: "PurchaseOrder",
        entityId: id,
        // Nomor otomatis yang sudah melekat akan menjadi celah nomor, dan tercatat di sini (keputusan D-6).
        metadata: { documentNumber: current.documentNumber, partyName: current.partyName },
      },
      tx,
    );
  });
}