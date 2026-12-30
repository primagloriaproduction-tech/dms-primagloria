import type { CompanySideValue } from "@/features/bast/bast.constants";
import {
  DOCUMENT_STATUSES,
  type DocumentStatusValue,
} from "@/features/documents/document.constants";

export type StatusCounts = Record<DocumentStatusValue, number>;

type StatusGroup = { status: DocumentStatusValue; _count: { _all: number } };

/** Status tanpa dokumen tetap tampil dengan angka 0. */
export function toStatusCounts(groups: StatusGroup[]): StatusCounts {
  const counts = Object.fromEntries(DOCUMENT_STATUSES.map((s) => [s, 0])) as StatusCounts;
  for (const group of groups) counts[group.status] = group._count._all;
  return counts;
}

type BastParties = { companySide: CompanySideValue; handoverName: string; receiverName: string };

/** Menampilkan lawan transaksi, atau kedua pihak bila perusahaan tidak terlibat. */
export function describeBastParties({ companySide, handoverName, receiverName }: BastParties) {
  if (companySide === "HANDOVER") return receiverName;
  if (companySide === "RECEIVER") return handoverName;
  return `${handoverName} → ${receiverName}`;
}

export function newestFirst<T extends { createdAt: Date }>(items: T[], limit: number): T[] {
  return [...items].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()).slice(0, limit);
}