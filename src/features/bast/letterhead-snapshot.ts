import { z } from "zod";

const letterheadSnapshotSchema = z.object({
  storageKey: z.string(),
  mimeType: z.string(),
  sha256: z.string(),
  widthMm: z.number(),
  alignment: z.enum(["LEFT", "CENTER", "RIGHT"]),
  marginTopMm: z.number(),
  gapBottomMm: z.number(),
  widthPx: z.number(),
  heightPx: z.number(),
});

export type LetterheadSnapshot = z.infer<typeof letterheadSnapshotSchema>;

export const parseLetterheadSnapshot = (value: unknown) => letterheadSnapshotSchema.parse(value);