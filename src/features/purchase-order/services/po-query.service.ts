import "server-only";
import { getPagination } from "@/lib/pagination";
import { countPurchaseOrders, findPurchaseOrderDetail, findPurchaseOrderList, } from "../repositories/po.repository";

import type { Prisma } from "@/generated/prisma/client";
import { buildCommonWhere, type DocumentFilters } from "@/features/documents/document.filters";
import type { PoTypeValue } from "../po.constants";

function toListWhere(filters: DocumentFilters<PoTypeValue>): Prisma.PurchaseOrderWhereInput {
  const contains = { contains: filters.search, mode: "insensitive" as const };

  return {
    ...buildCommonWhere(filters),
    type: filters.type,
    ...(filters.search ? { OR: [{ documentNumber: contains }, { partyName: contains }] } : {}),
  };
}

export async function listPurchaseOrders(
  filters: DocumentFilters<PoTypeValue>,
  requestedPage: number,
) {
  const where = toListWhere(filters);
  const pagination = getPagination(await countPurchaseOrders(where), requestedPage);
  const items = await findPurchaseOrderList(pagination, where);
  return { items, pagination };
}

export function getPurchaseOrderDetail(id: string) {
  return findPurchaseOrderDetail(id);
}