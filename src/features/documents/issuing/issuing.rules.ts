export const ISSUING_STALE_AFTER_MINUTES = 5; // keputusan P-9

/** Dokumen yang macet di ISSUING lebih dari batas waktu boleh dicoba terbitkan ulang. */
export function isIssuingStale(issuingStartedAt: Date | null, now: Date): boolean {
  if (issuingStartedAt === null) return true;
  return now.getTime() - issuingStartedAt.getTime() > ISSUING_STALE_AFTER_MINUTES * 60_000;
}