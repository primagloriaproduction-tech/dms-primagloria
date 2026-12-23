export const PARTY_ROLES = ["VENDOR", "CUSTOMER"] as const;
export type PartyRoleValue = (typeof PARTY_ROLES)[number];

export const PARTY_ROLE_LABELS: Record<PartyRoleValue, string> = {
  VENDOR: "Vendor",
  CUSTOMER: "Customer",
};

export const PARTY_STATUS_FILTERS = ["active", "inactive", "all"] as const;
export type PartyStatusFilter = (typeof PARTY_STATUS_FILTERS)[number];

export const PARTY_STATUS_LABELS: Record<PartyStatusFilter, string> = {
  active: "Aktif",
  inactive: "Nonaktif",
  all: "Semua",
};

/** Nama mirip hanya dicek jika input cukup panjang, agar "PT" tidak mencocokkan semuanya. */
export const SIMILAR_NAME_MIN_LENGTH = 3;