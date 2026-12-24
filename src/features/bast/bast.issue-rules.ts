type IssuableBast = {
  letterheadId: string | null;
  statement: string | null;
  location: string | null;
  handoverName: string;
  receiverName: string;
  items: unknown[];
};

const REQUIREMENTS: { field: string; label: string; isMet: (bast: IssuableBast) => boolean }[] = [
  { field: "letterheadId", label: "kop surat", isMet: (b) => Boolean(b.letterheadId) },
  { field: "statement", label: "pernyataan serah terima", isMet: (b) => Boolean(b.statement) },
  { field: "location", label: "lokasi", isMet: (b) => Boolean(b.location) },
  { field: "handover", label: "pihak yang menyerahkan", isMet: (b) => b.handoverName !== "" },
  { field: "receiver", label: "pihak yang menerima", isMet: (b) => b.receiverName !== "" },
  { field: "items", label: "minimal satu item", isMet: (b) => b.items.length > 0 },
];

/** Syarat terbit yang belum terpenuhi (keputusan C-1). */
export function findMissingRequirements(bast: IssuableBast) {
  return REQUIREMENTS.filter((requirement) => !requirement.isMet(bast));
}