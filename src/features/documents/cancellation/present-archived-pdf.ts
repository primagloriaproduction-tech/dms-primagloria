import "server-only";
import { degrees, PDFDocument, rgb, StandardFonts } from "pdf-lib";
import { toSafeFileName } from "@/lib/file-name";

const STAMP = "DIBATALKAN";
const ANGLE = 35;

async function stampCancelled(archived: Buffer): Promise<Buffer> {
  const pdf = await PDFDocument.load(archived);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const radians = (ANGLE * Math.PI) / 180;

  for (const page of pdf.getPages()) {
    const { width, height } = page.getSize();
    const size = width / 8;
    const halfText = font.widthOfTextAtSize(STAMP, size) / 2;

    page.drawText(STAMP, {
      x: width / 2 - halfText * Math.cos(radians),
      y: height / 2 - halfText * Math.sin(radians),
      size,
      font,
      color: rgb(0.8, 0.1, 0.1),
      opacity: 0.35,
      rotate: degrees(ANGLE),
    });
  }
  return Buffer.from(await pdf.save());
}

/** Arsip asli tidak pernah diubah; stempel hanya ada pada salinan yang disajikan. */
export async function presentArchivedPdf(archived: Buffer, name: string, status: string) {
  const isCancelled = status === "CANCELLED";

  return {
    buffer: isCancelled ? await stampCancelled(archived) : archived,
    fileName: toSafeFileName(isCancelled ? `${name}-DIBATALKAN` : name),
  };
}