import "server-only";
import { getPagination } from "@/lib/pagination";
import { countBasts, findBastDetail, findBastList } from "../repositories/bast.repository";

import type { Prisma } from "@/generated/prisma/client";
import { buildCommonWhere, type DocumentFilters } from "@/features/documents/document.filters";
import type { BastTypeValue } from "../bast.constants";

function toListWhere(filters: DocumentFilters<BastTypeValue>): Prisma.BastDocumentWhereInput {
  const contains = { contains: filters.search, mode: "insensitive" as const };

  return {
    ...buildCommonWhere(filters),
    type: filters.type,
    ...(filters.search
      ? {
          OR: [
            { documentNumber: contains },
            { handoverName: contains },
            { receiverName: contains },
          ],
        }
      : {}),
  };
}

export async function listBasts(filters: DocumentFilters<BastTypeValue>, requestedPage: number) {
  const where = toListWhere(filters);
  const pagination = getPagination(await countBasts(where), requestedPage);
  const items = await findBastList(pagination, where);
  return { items, pagination };
}

export function getBastDetail(id: string) {
  return findBastDetail(id);
}