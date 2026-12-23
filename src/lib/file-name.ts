/** "PO/PG/2026/0001" -> "PO-PG-2026-0001.pdf". Karakter selain huruf, angka, titik, garis bawah, dan strip diganti. */
export function toSafeFileName(base: string, extension = "pdf"): string {
  const sanitized = base
    .replace(/[^A-Za-z0-9._-]+/g, "-")
    .replace(/-{2,}/g, "-")
    .replace(/^-|-$/g, "");

  return `${sanitized || "dokumen"}.${extension}`;
}