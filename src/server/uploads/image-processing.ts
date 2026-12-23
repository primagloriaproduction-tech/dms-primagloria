import sharp from "sharp";
import { ValidationError } from "@/server/errors";
import type { AllowedImageMime, ValidatedImage } from "./image-upload";

export type ImageProcessingOptions = {
  fieldName: string;
  maxWidthPx: number;
  minWidthPx: number;
  minHeightPx: number;
  /** Batas piksel gambar masukan, melindungi dari "bom dekompresi". */
  maxInputPixels: number;
};

export type ProcessedImage = {
  buffer: Buffer;
  mimeType: AllowedImageMime;
  extension: string;
  widthPx: number;
  heightPx: number;
};

/**
 * Mendekode lalu meng-encode ulang gambar: menerapkan orientasi EXIF, membuang metadata,
 * dan memperkecil gambar yang terlalu lebar dengan rasio aspek tetap (tanpa pembesaran).
 */
export async function processImage(
  input: ValidatedImage,
  options: ImageProcessingOptions,
): Promise<ProcessedImage> {
  const { fieldName } = options;
  const isPng = input.mimeType === "image/png";

  try {
    const pipeline = sharp(input.buffer, { limitInputPixels: options.maxInputPixels })
      .rotate()
      .resize({ width: options.maxWidthPx, withoutEnlargement: true });

    const { data, info } = await (
      isPng ? pipeline.png({ compressionLevel: 9 }) : pipeline.jpeg({ quality: 90 })
    ).toBuffer({ resolveWithObject: true });

    if (info.width < options.minWidthPx || info.height < options.minHeightPx) {
      throw new ValidationError("Ukuran gambar terlalu kecil.", {
        [fieldName]: [`Gambar minimal ${options.minWidthPx} x ${options.minHeightPx} piksel.`],
      });
    }

    return {
      buffer: data,
      mimeType: isPng ? "image/png" : "image/jpeg",
      extension: isPng ? "png" : "jpg",
      widthPx: info.width,
      heightPx: info.height,
    };
  } catch (error) {
    if (error instanceof ValidationError) throw error;

    throw new ValidationError("File gambar rusak atau terlalu besar untuk diproses.", {
      [fieldName]: ["File gambar rusak atau terlalu besar untuk diproses."],
    });
  }
}