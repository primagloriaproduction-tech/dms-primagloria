import type { PoItemInput } from "../schemas/po-draft.schema";
import type { CalcItemInput } from "./calculate-po";

export function toCalcItems(items: readonly Partial<PoItemInput>[] | undefined): CalcItemInput[] {
  return (items ?? []).map((item) => ({
    quantity: item?.quantity ?? "",
    unitPrice: item?.unitPrice ?? "",
    discountType: item?.discountType ?? "PERCENT",
    discountValue: item?.discountValue ?? "0",
    taxRate: item?.taxRate ?? "0",
  }));
}