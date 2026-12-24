import { parseDateOnly } from "@/lib/date-only";
import { DOCUMENT_STATUSES, type DocumentStatusValue } from "./document.constants";

export type SearchParams = Record<string, string | string[] | undefined>;

export type DocumentFilters<TType extends string> = {
  search: string;
  type?: TType;
  status?: DocumentStatusValue;
  from?: string; // yyyy-mm-dd
  to?: string;
};

const first = (value: string | string[] | undefined) =>
  (Array.isArray(value) ? value[0] : value)?.trim() ?? "";

const oneOf = <T extends string>(options: readonly T[], value: string) =>
  options.find((option) => option === value);

const validDate = (value: string) => (parseDateOnly(value) ? value : undefined);

/** Nilai URL yang tidak dikenal diabaikan, bukan menimbulkan error. */
export function parseDocumentFilters<TType extends string>(
  params: SearchParams,
  types: readonly TType[],
): DocumentFilters<TType> {
  return {
    search: first(params.q).slice(0, 100),
    type: oneOf(types, first(params.type)),
    status: oneOf(DOCUMENT_STATUSES, first(params.status)),
    from: validDate(first(params.from)),
    to: validDate(first(params.to)),
  };
}

export function toFilterQuery({ search, type, status, from, to }: DocumentFilters<string>) {
  return { q: search || undefined, type, status, from, to };
}

export function isFiltered(filters: DocumentFilters<string>): boolean {
  return Object.values(toFilterQuery(filters)).some(Boolean);
}

/** Bagian kondisi yang sama untuk PO dan BAST. */
export function buildCommonWhere({ status, from, to }: DocumentFilters<string>) {
  const gte = from ? (parseDateOnly(from) ?? undefined) : undefined;
  const lte = to ? (parseDateOnly(to) ?? undefined) : undefined;

  return {
    ...(status ? { status } : {}),
    ...(gte || lte ? { documentDate: { gte, lte } } : {}),
  };
}