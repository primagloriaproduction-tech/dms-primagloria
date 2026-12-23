import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { recordAudit } from "@/features/audit/audit.service";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import { getCompanySnapshot, loadSnapshotLogo } from "@/features/company/services/company.service";
import { toSafeFileName } from "@/lib/file-name";
import { sha256Hex } from "@/lib/hash";
import { AppError, NotFoundError } from "@/server/errors";
import { storage } from "@/server/storage";
import { buildPoPdfData, logoFormatFromMime, type PoRecordForPdf } from "../pdf/po-pdf.data";
import { PoDocument } from "../pdf/po-pdf-document";
import type { PdfLogo } from "../pdf/po-pdf.types";
import { findIssuedPdfFile, findPurchaseOrderById } from "../repositories/po.repository";

type PurchaseOrderRecord = NonNullable<Awaited<ReturnType<typeof findPurchaseOrderById>>>;
type PdfRequest = { userId: string; disposition: "inline" | "attachment" };
type PdfResult = { buffer: Buffer; fileName: string };

async function loadLogo(
  logo: Awaited<ReturnType<typeof loadSnapshotLogo>>,
): Promise<PdfLogo | null> {
  if (!logo) return null;

  const format = logoFormatFromMime(logo.mimeType);
  return format ? { data: logo.buffer, format } : null;
}

/** Dipakai oleh preview draft dan penerbitan, supaya keduanya menghasilkan tata letak yang sama. */
export async function renderPoPdf(
  po: PoRecordForPdf,
  company: CompanySnapshot,
  isDraft: boolean,
): Promise<Buffer> {
  const logo = await loadLogo(await loadSnapshotLogo(company));
  const data = buildPoPdfData(po, company, { isDraft });
  return renderToBuffer(PoDocument({ data, logo }));
}

async function getDraftPreview(po: PurchaseOrderRecord): Promise<PdfResult> {
  const company = await getCompanySnapshot(); // draft memakai profil terbaru
  return {
    buffer: await renderPoPdf(po, company, true),
    fileName: toSafeFileName(po.documentNumber ?? "PO-DRAFT"),
  };
}

async function getArchivedPdf(po: PurchaseOrderRecord, request: PdfRequest): Promise<PdfResult> {
  const file = await findIssuedPdfFile(po.id);
  if (!file) throw new AppError("Arsip PDF dokumen ini tidak ditemukan.", "ARCHIVE_MISSING");

  const buffer = await storage.get(file.storageKey);
  if (!buffer) throw new AppError("File arsip PDF hilang dari penyimpanan.", "ARCHIVE_MISSING");
  if (sha256Hex(buffer) !== file.sha256) {
    throw new AppError("File arsip PDF tidak lolos pemeriksaan integritas.", "ARCHIVE_CORRUPT");
  }

  await recordAudit({
    userId: request.userId,
    action: "po.pdf.download",
    entityType: "PurchaseOrder",
    entityId: po.id,
    metadata: { documentNumber: po.documentNumber, disposition: request.disposition },
  });

  return { buffer, fileName: toSafeFileName(po.documentNumber ?? po.id) };
}

export async function getPoPdf(id: string, request: PdfRequest): Promise<PdfResult> {
  const po = await findPurchaseOrderById(id);
  if (!po) throw new NotFoundError("Purchase Order tidak ditemukan.");

  switch (po.status) {
    case "DRAFT":
      return getDraftPreview(po);
    case "ISSUING":
      throw new NotFoundError("Dokumen masih dalam proses penerbitan.");
    default:
      return getArchivedPdf(po, request); // ISSUED dan CANCELLED memakai arsip yang sama
  }
}