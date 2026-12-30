import "server-only";
import { renderToBuffer } from "@react-pdf/renderer";
import { recordAudit } from "@/features/audit/audit.service";
import type { CompanySnapshot } from "@/features/company/company-snapshot";
import { getCompanySnapshot } from "@/features/company/services/company.service";
import { readArchivedPdf } from "@/features/documents/issuing/read-archived-pdf";
import { toSafeFileName } from "@/lib/file-name";
import { NotFoundError } from "@/server/errors";
import { BastPdfDocument } from "../pdf/bast-pdf-document";
import { buildBastPdfData, type BastRecordForPdf } from "../pdf/bast-pdf.data";
import type { BastPdfLetterhead } from "../pdf/bast-pdf.types";
import { findBastById, findIssuedBastPdfFile } from "../repositories/bast.repository";
import { buildLetterheadSnapshot, loadPdfLetterhead } from "./bast-letterhead.service";
import { presentArchivedPdf } from "@/features/documents/cancellation/present-archived-pdf";

type BastRecord = NonNullable<Awaited<ReturnType<typeof findBastById>>>;
type PdfRequest = { userId: string; disposition: "inline" | "attachment" };
type PdfResult = { buffer: Buffer; fileName: string };

/** Dipakai oleh preview dan penerbitan, supaya tata letaknya sama. */
export async function renderBastPdf(
  bast: BastRecordForPdf,
  company: CompanySnapshot,
  letterhead: BastPdfLetterhead | null,
  isDraft: boolean,
): Promise<Buffer> {
  const data = buildBastPdfData(bast, company, { isDraft });
  return renderToBuffer(BastPdfDocument({ data, letterhead }));
}

async function getDraftPreview(bast: BastRecord): Promise<PdfResult> {
  const company = await getCompanySnapshot(); // draft memakai profil terbaru
  const letterhead = bast.letterheadId
    ? await loadPdfLetterhead(await buildLetterheadSnapshot(bast.letterheadId))
    : null;

  return {
    buffer: await renderBastPdf(bast, company, letterhead, true),
    fileName: toSafeFileName(bast.documentNumber ?? "BAST-DRAFT"),
  };
}

async function getArchivedPdf(bast: BastRecord, request: PdfRequest): Promise<PdfResult> {
  const buffer = await readArchivedPdf(await findIssuedBastPdfFile(bast.id));

  await recordAudit({
    userId: request.userId,
    action: "bast.pdf.download",
    entityType: "BastDocument",
    entityId: bast.id,
    metadata: { documentNumber: bast.documentNumber, disposition: request.disposition },
  });

  return presentArchivedPdf(buffer, bast.documentNumber ?? bast.id, bast.status);
}

export async function getBastPdf(id: string, request: PdfRequest): Promise<PdfResult> {
  const bast = await findBastById(id);
  if (!bast) throw new NotFoundError("BAST tidak ditemukan.");

  switch (bast.status) {
    case "DRAFT":
      return getDraftPreview(bast);
    case "ISSUING":
      throw new NotFoundError("Dokumen masih dalam proses penerbitan.");
    default:
      return getArchivedPdf(bast, request);
  }
}