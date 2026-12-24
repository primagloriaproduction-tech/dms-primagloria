/** Format gambar yang didukung @react-pdf/renderer. */
export function imageFormatFromMime(mimeType: string): "png" | "jpg" | null {
  if (mimeType === "image/png") return "png";
  if (mimeType === "image/jpeg") return "jpg";
  return null;
}