import "server-only";
import { getPagination } from "@/lib/pagination";
import { countBasts, findBastList } from "../repositories/bast.repository";

export async function listBasts(requestedPage: number) {
  const total = await countBasts();
  const pagination = getPagination(total, requestedPage);
  const items = await findBastList(pagination);
  return { items, pagination };
}