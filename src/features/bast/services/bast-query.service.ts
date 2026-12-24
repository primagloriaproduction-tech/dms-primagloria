import "server-only";
import { getPagination } from "@/lib/pagination";
import { countBasts, findBastDetail, findBastList } from "../repositories/bast.repository";

export async function listBasts(requestedPage: number) {
  const total = await countBasts();
  const pagination = getPagination(total, requestedPage);
  const items = await findBastList(pagination);
  return { items, pagination };
}

export function getBastDetail(id: string) {
  return findBastDetail(id);
}