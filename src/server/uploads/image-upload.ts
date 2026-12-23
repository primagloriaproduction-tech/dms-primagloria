import "server-only";
import { fileTypeFromBuffer } from "file-type";
import { ValidationError } from "@/server/errors";

const ALLOWED_IMAGES = {
  "image/png": "png",
  "image/jpeg": "jpg",
} as const;

export type AllowedImageMime = keyof typeof ALLOWED_IMAGES;

export type ValidatedImage = {
  buffer: Buffer;
  mimeType: AllowedImageMime;
  extension: string;
  sizeBytes: number;
};

type Options = { maxBytes: number; fieldName: string };

export async function validateImageUpload(
  file: File | null | undefined,
  { maxBytes, fieldName }: Options,
): Promise<ValidatedImage> {
  if (!file || file.size === 0) {
    throw new ValidationError("File belum dipilih.", { [fieldName]: ["File wajib dipilih."] });
  }
  if (file.size > maxBytes) {
    const maxMb = maxBytes / (1024 * 1024);
    throw new ValidationError(`Ukuran file melebihi ${maxMb} MB.`, {
      [fieldName]: [`Ukuran maksimal ${maxMb} MB.`],
    });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const detected = await fileTypeFromBuffer(buffer);
  const mimeType = detected?.mime as AllowedImageMime | undefined;

  if (!mimeType || !(mimeType in ALLOWED_IMAGES)) {
    throw new ValidationError("Format file tidak didukung.", {
      [fieldName]: ["Hanya file PNG atau JPG yang diizinkan."],
    });
  }

  return {
    buffer,
    mimeType,
    extension: ALLOWED_IMAGES[mimeType],
    sizeBytes: buffer.length,
  };
}