import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processImage, type ImageProcessingOptions } from "@/server/uploads/image-processing";
import type { ValidatedImage } from "@/server/uploads/image-upload";
import { ValidationError } from "@/server/errors";

const options: ImageProcessingOptions = {
  fieldName: "file",
  maxWidthPx: 2480,
  minWidthPx: 300,
  minHeightPx: 40,
  maxInputPixels: 40_000_000,
};

async function makeImage(
  width: number,
  height: number,
  format: "png" | "jpeg",
): Promise<ValidatedImage> {
  const base = sharp({
    create: { width, height, channels: 3, background: { r: 240, g: 240, b: 240 } },
  });
  const buffer = await (format === "png" ? base.png() : base.jpeg()).toBuffer();

  return {
    buffer,
    mimeType: format === "png" ? "image/png" : "image/jpeg",
    extension: format === "png" ? "png" : "jpg",
    sizeBytes: buffer.length,
  };
}

describe("processImage", () => {
  it("memperkecil gambar yang terlalu lebar dengan rasio aspek tetap", async () => {
    const result = await processImage(await makeImage(3000, 500, "png"), options);

    expect(result.widthPx).toBe(2480);
    expect(result.heightPx).toBeGreaterThanOrEqual(413);
    expect(result.heightPx).toBeLessThanOrEqual(414); // 500 x 2480 / 3000 = 413.3
  });

  it("tidak membesarkan gambar yang sudah lebih kecil dari batas", async () => {
    const result = await processImage(await makeImage(1000, 200, "png"), options);
    expect([result.widthPx, result.heightPx]).toEqual([1000, 200]);
  });

  it("mempertahankan format PNG dan JPG", async () => {
    const png = await processImage(await makeImage(800, 100, "png"), options);
    const jpg = await processImage(await makeImage(800, 100, "jpeg"), options);

    expect([png.mimeType, png.extension]).toEqual(["image/png", "png"]);
    expect([jpg.mimeType, jpg.extension]).toEqual(["image/jpeg", "jpg"]);
    expect((await sharp(png.buffer).metadata()).format).toBe("png");
    expect((await sharp(jpg.buffer).metadata()).format).toBe("jpeg");
  });

  it("menolak gambar yang terlalu kecil", async () => {
    await expect(processImage(await makeImage(100, 20, "png"), options)).rejects.toBeInstanceOf(
      ValidationError,
    );
  });

  it("menolak file yang rusak walau berawalan tanda tangan PNG", async () => {
    const corrupt = Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.from("bukan-gambar-sungguhan"),
    ]);

    await expect(
      processImage(
        { buffer: corrupt, mimeType: "image/png", extension: "png", sizeBytes: corrupt.length },
        options,
      ),
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("menolak gambar yang melebihi batas piksel masukan", async () => {
    const image = await makeImage(2000, 1000, "png");
    await expect(
      processImage(image, { ...options, maxInputPixels: 1_000_000 }),
    ).rejects.toBeInstanceOf(ValidationError);
  });
});