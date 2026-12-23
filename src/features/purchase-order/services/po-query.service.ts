import "server-only";
import { getPagination } from "@/lib/pagination";
import { countPurchaseOrders, findPurchaseOrderDetail, findPurchaseOrderList, } from "../repositories/po.repository";

export async function listPurchaseOrders(requestedPage: number) {
  const total = await countPurchaseOrders();
  const pagination = getPagination(total, requestedPage);
  const items = await findPurchaseOrderList(pagination);
  return { items, pagination };
}

export function getPurchaseOrderDetail(id: string) {
  return findPurchaseOrderDetail(id);
}