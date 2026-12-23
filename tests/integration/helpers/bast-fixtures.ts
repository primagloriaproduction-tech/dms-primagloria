import { randomUUID } from "node:crypto";
import { prisma } from "@/server/db";

export function seedLetterhead(
  userId: string,
  options: { name?: string; scope?: "LIBRARY" | "DOCUMENT_ONLY"; isActive?: boolean } = {},
) {
  return prisma.bastLetterhead.create({
    data: {
      name: options.name ?? "Kop Uji",
      scope: options.scope ?? "LIBRARY",
      storageKey: `letterheads/${randomUUID()}.png`,
      mimeType: "image/png",
      fileSizeBytes: 1000,
      widthPx: 1000,
      heightPx: 100,
      sha256: "x",
      isActive: options.isActive ?? true,
      createdById: userId,
    },
  });
}