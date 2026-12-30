import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { recordAudit } from "@/features/audit/audit.service";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import { getCompanySnapshot, loadSnapshotLogo } from "@/features/company/services/company.service";
import { toSafeFileName } from "@/lib/file-name";
import { NotFoundError } from "@/server/errors";
import { buildPoPdfData, logoFormatFromMime, type PoRecordForPdf } from "../pdf/po-pdf.data";
import { PoDocument } from "../pdf/po-pdf-document";
import type { PdfLogo } from "../pdf/po-pdf.types";
import { findIssuedPdfFile, findPurchaseOrderById } from "../repositories/po.repository";
import { readArchivedPdf } from "@/features/documents/issuing/read-archived-pdf";
import { presentArchivedPdf } from "@/features/documents/cancellation/present-archived-pdf";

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
  const buffer = await readArchivedPdf(await findIssuedPdfFile(po.id));

  await recordAudit({
    userId: request.userId,
    action: "po.pdf.download",
    entityType: "PurchaseOrder",
    entityId: po.id,
    metadata: { documentNumber: po.documentNumber, disposition: request.disposition },
  });

    return presentArchivedPdf(buffer, po.documentNumber ?? po.id, po.status);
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