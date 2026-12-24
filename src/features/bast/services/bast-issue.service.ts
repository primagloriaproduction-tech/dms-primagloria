import "server-only";
import {
  isCompanyProfileReady,
  parseCompanySnapshot,
  type CompanySnapshot,
} from "@/features/company/company-snapshot";
import { getCompanySnapshot } from "@/features/company/services/company.service";
import {
  finalizeIssuance,
  retryIssuance,
  type IssuanceAdapter,
} from "@/features/documents/issuing/finalize-issuance";
import { partsFromDocumentDate } from "@/features/numbering/document-number";
import { allocateDocumentNumber } from "@/features/numbering/services/number-allocator";
import { parsePartySnapshot, partySnapshotFromCompany } from "@/features/parties/party-snapshot";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import type { BastSide } from "../bast.constants";
import { findMissingRequirements } from "../bast.issue-rules";
import { parseLetterheadSnapshot } from "../letterhead-snapshot";
import {
  claimBastForIssuing,
  claimStaleBastIssuing,
  findBastById,
  findBastIdByNumber,
  insertBastDocumentFile,
  markBastIssued,
  revertBastIssuingToDraft,
} from "../repositories/bast.repository";
import { resolveMasterParty } from "./bast-draft.service";
import { buildLetterheadSnapshot, loadPdfLetterhead } from "./bast-letterhead.service";
import { renderBastPdf } from "./bast-pdf.service";

type Tx = Prisma.TransactionClient;
type BastRecord = NonNullable<Awaited<ReturnType<typeof findBastById>>>;

async function getBastOrThrow(id: string) {
  const bast = await findBastById(id);
  if (!bast) throw new NotFoundError("BAST tidak ditemukan.");
  return bast;
}

function assertReadyToIssue(bast: BastRecord, company: CompanySnapshot) {
  if (!isCompanyProfileReady(company)) {
    throw new ValidationError("Lengkapi nama dan alamat di Profil Perusahaan sebelum menerbitkan.");
  }

  const missing = findMissingRequirements(bast);
  if (missing.length === 0) return;

  throw new ValidationError(
    `Lengkapi sebelum menerbitkan: ${missing.map(({ label }) => label).join(", ")}.`,
    Object.fromEntries(missing.map(({ field, label }) => [field, [`Wajib diisi: ${label}.`]])),
  );
}

/** Pihak perusahaan dan master diperbarui saat terbit; pihak yang diketik tetap (keputusan C-4). */
async function freezeParty(bast: BastRecord, side: BastSide, company: CompanySnapshot, tx: Tx) {
  if (bast.companySide === (side === "handover" ? "HANDOVER" : "RECEIVER")) {
    return partySnapshotFromCompany(company);
  }

  const partyId = side === "handover" ? bast.handoverPartyId : bast.receiverPartyId;
  if (partyId) return (await resolveMasterParty(partyId, side, tx)).snapshot;

  return parsePartySnapshot(side === "handover" ? bast.handoverSnapshot : bast.receiverSnapshot);
}

async function resolveNumberForIssue(bast: BastRecord, tx: Tx): Promise<string> {
  if (bast.documentNumber) return bast.documentNumber;
  if (bast.numberingMethod === "MANUAL") {
    throw new ValidationError("Nomor dokumen manual belum diisi.");
  }

  const allocated = await allocateDocumentNumber(tx, {
    documentType: "BAST",
    period: partsFromDocumentDate(bast.documentDate),
    isNumberTaken: async (number) => (await findBastIdByNumber(number, tx)) !== null,
  });
  return allocated.documentNumber;
}

async function startIssuing(id: string, expectedVersion: number): Promise<void> {
  const bast = await getBastOrThrow(id);

  if (bast.status !== "DRAFT") throw new ConflictError("Hanya draft yang dapat diterbitkan.");
  if (bast.version !== expectedVersion) {
    throw new ConflictError("Draft sudah berubah. Muat ulang halaman, lalu coba lagi.");
  }

  const company = await getCompanySnapshot();
  assertReadyToIssue(bast, company);
  const letterheadSnapshot = await buildLetterheadSnapshot(bast.letterheadId!);
  await loadPdfLetterhead(letterheadSnapshot); // gagal lebih awal bila file kop bermasalah

  await prisma.$transaction(async (tx) => {
    const handover = await freezeParty(bast, "handover", company, tx);
    const receiver = await freezeParty(bast, "receiver", company, tx);
    const documentNumber = await resolveNumberForIssue(bast, tx);

    const claimed = await claimBastForIssuing(
      id,
      bast.version,
      {
        documentNumber,
        companySnapshot: company,
        handoverSnapshot: handover,
        handoverName: handover.name,
        receiverSnapshot: receiver,
        receiverName: receiver.name,
        letterheadSnapshot,
        issuingStartedAt: new Date(),
      },
      tx,
    );
    if (claimed === 0) {
      throw new ConflictError("Draft sudah berubah atau sedang diterbitkan pengguna lain.");
    }
  });
}

const bastIssuance: IssuanceAdapter<BastRecord> = {
  entityType: "BastDocument",
  auditPrefix: "bast",
  storageFolder: "documents/bast",

  async load(id) {
    const bast = await findBastById(id);
    if (!bast || bast.status !== "ISSUING" || !bast.documentNumber) return null;
    if (!bast.companySnapshot || !bast.letterheadSnapshot) return null;
    return { document: bast, documentNumber: bast.documentNumber };
  },

  async render(bast) {
    const letterhead = await loadPdfLetterhead(parseLetterheadSnapshot(bast.letterheadSnapshot));
    return renderBastPdf(bast, parseCompanySnapshot(bast.companySnapshot), letterhead, false);
  },

  auditMetadata: (bast) => ({
    handoverName: bast.handoverName,
    receiverName: bast.receiverName,
  }),

  async recordFile(tx, id, file) {
    await insertBastDocumentFile({ bastDocumentId: id, ...file }, tx);
  },
  markIssued: (tx, id, userId, issuedAt) => markBastIssued(id, userId, issuedAt, tx),
  revertToDraft: (tx, id) => revertBastIssuingToDraft(id, tx),

  async getIssuingState(id) {
    const bast = await findBastById(id);
    return bast ? { status: bast.status, issuingStartedAt: bast.issuingStartedAt } : null;
  },
  claimStale: (id, previousStartedAt, now) => claimStaleBastIssuing(id, previousStartedAt, now),
};

export async function issueBast(userId: string, id: string, expectedVersion: number) {
  await startIssuing(id, expectedVersion); // gagal di sini: draft tidak berubah
  return finalizeIssuance(bastIssuance, userId, id);
}

export function retryIssueBast(userId: string, id: string) {
  return retryIssuance(bastIssuance, userId, id);
}