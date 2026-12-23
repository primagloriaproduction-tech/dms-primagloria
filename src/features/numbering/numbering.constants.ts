export const DOCUMENT_TYPES = ["PURCHASE_ORDER", "BAST"] as const;
export type DocumentTypeValue = (typeof DOCUMENT_TYPES)[number];

export const DOCUMENT_TYPE_LABELS: Record<DocumentTypeValue, string> = {
  PURCHASE_ORDER: "Purchase Order",
  BAST: "BAST",
};

export const RESET_POLICIES = ["YEARLY", "MONTHLY", "NEVER"] as const;
export type ResetPolicyValue = (typeof RESET_POLICIES)[number];

export const RESET_POLICY_LABELS: Record<ResetPolicyValue, string> = {
  YEARLY: "Reset setiap tahun",
  MONTHLY: "Reset setiap bulan",
  NEVER: "Tidak pernah reset",
};

export const TEMPLATE_PLACEHOLDERS = ["{PREFIX}", "{YYYY}", "{YY}", "{MM}", "{SEQ}"] as const;

export const PADDING_MIN = 1;
export const PADDING_MAX = 8;
export const PREFIX_MAX_LENGTH = 10;
export const TEMPLATE_MAX_LENGTH = 100;