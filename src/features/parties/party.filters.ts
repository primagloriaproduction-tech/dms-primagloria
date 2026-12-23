import {
  PARTY_ROLES,
  PARTY_STATUS_FILTERS,
  type PartyRoleValue,
  type PartyStatusFilter,
} from "./party.constants";

export type PartyFilters = {
  search: string;
  role?: PartyRoleValue;
  status: PartyStatusFilter;
};

type SearchParams = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Query string tidak dipercaya: nilai di luar daftar diabaikan. */
export function parsePartyFilters(params: SearchParams): PartyFilters {
  return {
    search: (first(params.q) ?? "").trim().slice(0, 100),
    role: PARTY_ROLES.find((role) => role === first(params.role)),
    status: PARTY_STATUS_FILTERS.find((status) => status === first(params.status)) ?? "active",
  };
}