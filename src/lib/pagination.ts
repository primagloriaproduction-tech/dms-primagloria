export const PAGE_SIZE = 20;

export function parsePage(value: string | string[] | undefined): number {
  const raw = Array.isArray(value) ? value[0] : value;
  const page = Number.parseInt(raw ?? "", 10);
  return Number.isInteger(page) && page > 0 ? page : 1;
}

export function getPagination(total: number, requestedPage: number, pageSize = PAGE_SIZE) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const page = Math.min(requestedPage, totalPages);

  return { page, pageSize, total, totalPages, skip: (page - 1) * pageSize, take: pageSize };
}