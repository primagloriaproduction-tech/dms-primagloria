import "server-only";
import {
  finalizeIssuance,
  retryIssuance,
  type IssuanceAdapter,
} from "@/features/documents/issuing/finalize-issuance";
import {
  isCompanyProfileReady,
  parseCompanySnapshot,
  type CompanySnapshot,
} from "@/features/company/company-snapshot";
import { getCompanySnapshot } from "@/features/company/services/company.service";
import { partsFromDocumentDate } from "@/features/numbering/document-number";
import { allocateDocumentNumber } from "@/features/numbering/services/number-allocator";
import { parsePartySnapshot } from "@/features/parties/party-snapshot";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/server/db";
import { ConflictError, NotFoundError, ValidationError } from "@/server/errors";
import type { CalcItemInput, CalcResult } from "../calculation/calculate-po";
import type { PoItemRow } from "../po.types";
import {
  claimDraftForIssuing,
  claimStaleIssuing,
  findPurchaseOrderById,
  findPurchaseOrderIdByNumber,
  insertDocumentFile,
  markIssued,
  replaceItems,
  revertIssuingToDraft,
} from "../repositories/po.repository";
import { calculateOrThrow, resolveMasterVendor } from "./po-draft.service";
import { renderPoPdf } from "./po-pdf.service";

type Tx = Prisma.TransactionClient;
type PurchaseOrderRecord = NonNullable<Awaited<ReturnType<typeof findPurchaseOrderById>>>;

// ───────────── pembantu ─────────────

async function getPurchaseOrderOrThrow(id: string) {
  const po = await findPurchaseOrderById(id);
  if (!po) throw new NotFoundError("Purchase Order tidak ditemukan.");
  return po;
}

function toCalcInputs(items: PurchaseOrderRecord["items"]): CalcItemInput[] {
  return items.map((item) => ({
    quantity: item.quantity.toFixed(),
    unitPrice: item.unitPrice.toFixed(),
    discountType: item.discountType,
    discountValue: item.discountValue.toFixed(),
    taxRate: item.taxRate.toFixed(),
  }));
}

function toItemRows(items: PurchaseOrderRecord["items"], calculation: CalcResult): PoItemRow[] {
  return items.map((item, index) => ({
    lineNo: index + 1,
    name: item.name,
    description: item.description,
    quantity: item.quantity.toFixed(),
    unit: item.unit,
    unitPrice: item.unitPrice.toFixed(),
    discountType: item.discountType,
    discountValue: item.discountValue.toFixed(),
    taxRate: item.taxRate.toFixed(),
    ...calculation.items[index],
  }));
}

function assertCompanyReady(company: CompanySnapshot) {
  if (!isCompanyProfileReady(company)) {
    throw new ValidationError(
      "Lengkapi nama dan alamat perusahaan di Pengaturan > Profil Perusahaan sebelum menerbitkan dokumen.",
    );
  }
}

/** Nomor manual dan nomor otomatis yang sudah melekat dari percobaan sebelumnya dipakai apa adanya. */
async function resolveNumberForIssue(po: PurchaseOrderRecord, tx: Tx): Promise<string> {
  if (po.documentNumber) return po.documentNumber;
  if (po.numberingMethod === "MANUAL") {
    throw new ValidationError("Nomor dokumen manual belum diisi.");
  }

  const allocated = await allocateDocumentNumber(tx, {
    documentType: "PURCHASE_ORDER",
    period: partsFromDocumentDate(po.documentDate),
    isNumberTaken: async (number) => (await findPurchaseOrderIdByNumber(number, tx)) !== null,
  });
  return allocated.documentNumber;
}

// ───────────── langkah 1: klaim dan bekukan (spesifik PO) ─────────────

async function startIssuing(id: string, expectedVersion: number): Promise<void> {
  const po = await getPurchaseOrderOrThrow(id);

  if (po.status !== "DRAFT") throw new ConflictError("Hanya draft yang dapat diterbitkan.");
  if (po.version !== expectedVersion) {
    throw new ConflictError("Draft sudah berubah. Muat ulang halaman, lalu coba lagi.");
  }
  if (po.items.length === 0) throw new ValidationError("Dokumen belum memiliki item.");

  const company = await getCompanySnapshot();
  assertCompanyReady(company);
  const calculation = calculateOrThrow(toCalcInputs(po.items));

  await prisma.$transaction(async (tx) => {
    // Vendor dari master diperbarui saat terbit (keputusan P-8); vendor yang diketik tetap.
    const vendor = po.partyId
      ? await resolveMasterVendor(po.partyId, tx)
      : { partyId: null, snapshot: parsePartySnapshot(po.partySnapshot) };

    // Nomor dialokasikan sebelum klaim: bila klaim kalah, transaksi dibatalkan dan nomor ikut kembali.
    const documentNumber = await resolveNumberForIssue(po, tx);

    const claimed = await claimDraftForIssuing(
      id,
      po.version,
      {
        documentNumber,
        companySnapshot: company,
        partySnapshot: vendor.snapshot,
        partyName: vendor.snapshot.name,
        subtotal: calculation.subtotal,
        totalDiscount: calculation.totalDiscount,
        totalTax: calculation.totalTax,
        grandTotal: calculation.grandTotal,
        issuingStartedAt: new Date(),
      },
      tx,
    );
    if (claimed === 0) {
      throw new ConflictError(
        "Draft sudah berubah atau sedang diterbitkan pengguna lain. Muat ulang halaman.",
      );
    }

    await replaceItems(id, toItemRows(po.items, calculation), tx);
  });
}

// ───────────── adapter untuk modul penerbitan bersama ─────────────

const poIssuance: IssuanceAdapter<PurchaseOrderRecord> = {
  entityType: "PurchaseOrder",
  auditPrefix: "po",
  storageFolder: "documents/purchase-orders",

  async load(id) {
    const po = await findPurchaseOrderById(id);
    if (!po || po.status !== "ISSUING" || !po.documentNumber || !po.companySnapshot) return null;
    return { document: po, documentNumber: po.documentNumber };
  },

  render: (po) => renderPoPdf(po, parseCompanySnapshot(po.companySnapshot), false),

  auditMetadata: (po) => ({ partyName: po.partyName, grandTotal: po.grandTotal.toFixed(2) }),

  async recordFile(tx, id, file) {
    await insertDocumentFile({ purchaseOrderId: id, ...file }, tx);
  },
  markIssued: (tx, id, userId, issuedAt) => markIssued(id, userId, issuedAt, tx),
  revertToDraft: (tx, id) => revertIssuingToDraft(id, tx),

  async getIssuingState(id) {
    const po = await findPurchaseOrderById(id);
    return po ? { status: po.status, issuingStartedAt: po.issuingStartedAt } : null;
  },
  claimStale: (id, previousStartedAt, now) => claimStaleIssuing(id, previousStartedAt, now),
};

// ───────────── use case ─────────────

export async function issuePo(
  userId: string,
  id: string,
  expectedVersion: number,
): Promise<{ documentNumber: string }> {
  await startIssuing(id, expectedVersion); // gagal di sini: transaksi batal, draft tidak berubah
  return finalizeIssuance(poIssuance, userId, id);
}

export function retryIssuePo(userId: string, id: string): Promise<{ documentNumber: string }> {
  return retryIssuance(poIssuance, userId, id);
}