import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import { partySnapshotFromCompany, toPartySnapshot, type PartySnapshot } from "@/features/parties/party-snapshot";
import { getCompanySnapshot } from "@/features/company/services/company.service";
import { resolveDraftDocumentNumber } from "@/features/documents/draft-number";
import { findLetterheadById } from "@/features/letterheads/repositories/letterhead.repository";
import { toPartyValues } from "@/features/parties/party.mapper";
import { findPartyById, insertParty } from "@/features/parties/repositories/party.repository";
import type { Prisma } from "@/generated/prisma/client";
import { formatDateOnly, parseDateOnly } from "@/lib/date-only";
import { diffFields } from "@/lib/diff";
import { emptyToNull } from "@/lib/text";
import { prisma } from "@/server/db";
import { isUniqueViolation } from "@/server/db-errors";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import type { BastSide } from "../bast.constants";
import {
  buildBastItemRows,
  buildReferenceFields,
  buildTypeDetails,
  deriveCompanySide,
} from "../bast.builders";
import type { BastHeaderData } from "../bast.types";
import {
  deleteBastDraftById,
  findBastById,
  findBastIdByNumber,
  insertBast,
  replaceBastItems,
  updateBastDraftHeader,
} from "../repositories/bast.repository";
import type { BastDraftInput, BastPartyInput } from "../schemas/bast-draft.schema";

type Tx = Prisma.TransactionClient;
type ResolvedParty = { partyId: string | null; snapshot: PartySnapshot };
type BastRecord = NonNullable<Awaited<ReturnType<typeof findBastById>>>;

const TRACKED_FIELDS = [
  "type",
  "numberingMethod",
  "documentNumber",
  "documentDate",
  "location",
  "handoverName",
  "receiverName",
  "letterheadId",
  "itemCount",
] as const;

// ───────────── error ─────────────

const numberTakenError = () =>
  new ValidationError("Nomor dokumen sudah dipakai.", {
    documentNumber: ["Nomor dokumen sudah dipakai."],
  });

const partyError = (side: BastSide, message: string) =>
  new ValidationError(message, { [side]: [message] });

const letterheadError = (message: string) =>
  new ValidationError(message, { letterheadId: [message] });

// ───────────── pihak ─────────────

async function resolveCompanyParty(): Promise<ResolvedParty> {
  // Draft memakai profil terbaru. Pada penerbitan data ini diperbarui lagi lalu dibekukan.
  return { partyId: null, snapshot: partySnapshotFromCompany(await getCompanySnapshot()) };
}

export async function resolveMasterParty(partyId: string, side: BastSide, tx: Tx): Promise<ResolvedParty> {
  const master = await findPartyById(partyId, tx);

  if (!master) throw partyError(side, "Pihak tidak ditemukan.");
  if (!master.isActive) throw partyError(side, "Pihak nonaktif tidak dapat dipilih.");

  return { partyId: master.id, snapshot: toPartySnapshot(master) };
}

async function resolveNewParty(
  party: Extract<BastPartyInput, { source: "NEW" }>,
  userId: string,
  tx: Tx,
): Promise<ResolvedParty> {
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

  const created = await insertParty(values, [party.role], tx);
  await recordAudit(
    {
      userId,
      action: "party.create",
      entityType: "Party",
      entityId: created.id,
      metadata: { name: created.name, roles: party.role, via: "bast" },
    },
    tx,
  );
  return { partyId: created.id, snapshot };
}

function resolveParty(
  party: BastPartyInput,
  side: BastSide,
  userId: string,
  tx: Tx,
): Promise<ResolvedParty> {
  switch (party.source) {
    case "COMPANY":
      return resolveCompanyParty();
    case "MASTER":
      return resolveMasterParty(party.partyId, side, tx);
    case "NEW":
      return resolveNewParty(party, userId, tx);
  }
}

// ───────────── kop surat dan nomor ─────────────

/** Kop boleh kosong pada draft (wajib saat terbit). Kop nonaktif hanya boleh bila memang sudah terpasang. */
async function resolveLetterheadId(
  letterheadId: string,
  currentLetterheadId: string | null,
  tx: Tx,
): Promise<string | null> {
  if (letterheadId === "") return null;

  const letterhead = await findLetterheadById(letterheadId, tx);
  if (!letterhead) throw letterheadError("Kop surat tidak ditemukan.");

  const isStillAttached = letterhead.id === currentLetterheadId;
  if (letterhead.scope === "LIBRARY" && !letterhead.isActive && !isStillAttached) {
    throw letterheadError("Kop nonaktif tidak dapat dipilih.");
  }
  return letterhead.id;
}

async function assertNumberAvailable(documentNumber: string, selfId?: string) {
  const existing = await findBastIdByNumber(documentNumber);
  if (existing && existing.id !== selfId) throw numberTakenError();
}

// ───────────── pembangun header dan audit ─────────────

function toDate(value: string): Date {
  const date = parseDateOnly(value);
  if (!date) throw new ValidationError("Tanggal tidak valid.");
  return date;
}

function buildHeader(
  input: BastDraftInput,
  parties: { handover: ResolvedParty; receiver: ResolvedParty },
  letterheadId: string | null,
  documentNumber: string | null,
): BastHeaderData {
  return {
    type: input.type,
    numberingMethod: input.numberingMethod,
    documentNumber,
    documentDate: toDate(input.documentDate),
    location: emptyToNull(input.location),
    statement: emptyToNull(input.statement),
    notes: emptyToNull(input.notes),
    companySide: deriveCompanySide(input),
    handoverPartyId: parties.handover.partyId,
    handoverSnapshot: parties.handover.snapshot,
    handoverName: parties.handover.snapshot.name,
    handoverSignerName: emptyToNull(input.handoverSignerName),
    handoverSignerTitle: emptyToNull(input.handoverSignerTitle),
    receiverPartyId: parties.receiver.partyId,
    receiverSnapshot: parties.receiver.snapshot,
    receiverName: parties.receiver.snapshot.name,
    receiverSignerName: emptyToNull(input.receiverSignerName),
    receiverSignerTitle: emptyToNull(input.receiverSignerTitle),
    typeDetails: buildTypeDetails(input),
    referenceFields: buildReferenceFields(input.referenceFields),
    letterheadId,
  };
}

function trackedFromHeader(header: BastHeaderData, itemCount: number) {
  return {
    type: header.type,
    numberingMethod: header.numberingMethod,
    documentNumber: header.documentNumber,
    documentDate: formatDateOnly(header.documentDate),
    location: header.location,
    handoverName: header.handoverName,
    receiverName: header.receiverName,
    letterheadId: header.letterheadId,
    itemCount,
  };
}

function trackedFromRecord(bast: BastRecord) {
  return {
    type: bast.type,
    numberingMethod: bast.numberingMethod,
    documentNumber: bast.documentNumber,
    documentDate: formatDateOnly(bast.documentDate),
    location: bast.location,
    handoverName: bast.handoverName,
    receiverName: bast.receiverName,
    letterheadId: bast.letterheadId,
    itemCount: bast.items.length,
  };
}

// ───────────── use case ─────────────

async function getBastOrThrow(id: string) {
  const bast = await findBastById(id);
  if (!bast) throw new NotFoundError("BAST tidak ditemukan.");
  return bast;
}

function assertIsDraft(status: string, action: string) {
  if (status !== "DRAFT") throw new ConflictError(`Hanya draft yang dapat ${action}.`);
}

export function findBast(id: string) {
  return findBastById(id);
}

export async function createBastDraft(
  userId: string,
  input: BastDraftInput,
): Promise<{ id: string; version: number }> {
  deriveCompanySide(input); // menolak perusahaan di kedua sisi sebelum menyentuh database

  const documentNumber = resolveDraftDocumentNumber(null, input);
  if (documentNumber) await assertNumberAvailable(documentNumber);
  const items = buildBastItemRows(input);

  try {
    return await prisma.$transaction(async (tx) => {
      const letterheadId = await resolveLetterheadId(input.letterheadId, null, tx);
      const handover = await resolveParty(input.handover, "handover", userId, tx);
      const receiver = await resolveParty(input.receiver, "receiver", userId, tx);

      const header = buildHeader(input, { handover, receiver }, letterheadId, documentNumber);
      const bast = await insertBast(header, items, userId, tx);

      await recordAudit(
        {
          userId,
          action: "bast.create",
          entityType: "BastDocument",
          entityId: bast.id,
          metadata: {
            type: header.type,
            numberingMethod: header.numberingMethod,
            documentNumber: header.documentNumber,
            handoverName: header.handoverName,
            receiverName: header.receiverName,
            itemCount: items.length,
          },
        },
        tx,
      );
      return { id: bast.id, version: bast.version };
    });
  } catch (error) {
    if (isUniqueViolation(error)) throw numberTakenError(); // dua draft berebut nomor manual yang sama
    throw error;
  }
}

export async function updateBastDraft(
  userId: string,
  id: string,
  expectedVersion: number,
  input: BastDraftInput,
): Promise<{ version: number }> {
  const current = await getBastOrThrow(id);
  assertIsDraft(current.status, "diubah");

  deriveCompanySide(input);
  const documentNumber = resolveDraftDocumentNumber(current, input);
  if (documentNumber) await assertNumberAvailable(documentNumber, id);
  const items = buildBastItemRows(input);

  try {
    await prisma.$transaction(async (tx) => {
      const letterheadId = await resolveLetterheadId(input.letterheadId, current.letterheadId, tx);
      const handover = await resolveParty(input.handover, "handover", userId, tx);
      const receiver = await resolveParty(input.receiver, "receiver", userId, tx);
      const header = buildHeader(input, { handover, receiver }, letterheadId, documentNumber);

      const updated = await updateBastDraftHeader(id, expectedVersion, header, tx);
      if (updated === 0) {
        throw new ConflictError(
          "Draft sudah diubah pengguna lain atau statusnya berubah. Muat ulang halaman.",
        );
      }

      await replaceBastItems(id, items, tx);

      const changes = diffFields(
        trackedFromRecord(current),
        trackedFromHeader(header, items.length),
        TRACKED_FIELDS,
      );
      await recordAudit(
        { userId, action: "bast.update", entityType: "BastDocument", entityId: id, metadata: { changes } },
        tx,
      );
    });

    return { version: expectedVersion + 1 }; // klaim versi berhasil, jadi versi baru pasti +1
  } catch (error) {
    if (isUniqueViolation(error)) throw numberTakenError();
    throw error;
  }
}

export async function deleteBastDraft(userId: string, id: string): Promise<void> {
  const current = await getBastOrThrow(id);
  assertIsDraft(current.status, "dihapus");

  await prisma.$transaction(async (tx) => {
    const deleted = await deleteBastDraftById(id, tx);
    if (deleted === 0) {
      throw new ConflictError("Draft tidak dapat dihapus karena statusnya sudah berubah.");
    }

    await recordAudit(
      {
        userId,
        action: "bast.delete",
        entityType: "BastDocument",
        entityId: id,
        // Nomor otomatis yang sudah melekat akan menjadi celah nomor (keputusan D-6).
        metadata: {
          documentNumber: current.documentNumber,
          handoverName: current.handoverName,
          receiverName: current.receiverName,
        },
      },
      tx,
    );
  });
}