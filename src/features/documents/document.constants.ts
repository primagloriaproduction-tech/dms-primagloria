export const DOCUMENT_STATUSES = ["DRAFT", "ISSUING", "ISSUED", "CANCELLED"] as const;
export type DocumentStatusValue = (typeof DOCUMENT_STATUSES)[number];

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatusValue, string> = {
  DRAFT: "Draft",
  ISSUING: "Sedang diterbitkan",
  ISSUED: "Terbit",
  CANCELLED: "Dibatalkan",
};

export const NUMBERING_METHODS = ["AUTO", "MANUAL"] as const;
export type NumberingMethodValue = (typeof NUMBERING_METHODS)[number];

export const NUMBERING_METHOD_LABELS: Record<NumberingMethodValue, string> = {
  AUTO: "Otomatis",
  MANUAL: "Manual",
};