import "server-only";
import { cancelDocument } from "@/features/documents/cancellation/cancel-document";
import { markCancelled } from "../repositories/po.repository";

export function cancelPo(userId: string, id: string, reason: string) {
  return cancelDocument({
    userId,
    id,
    reason,
    entityType: "PurchaseOrder",
    auditPrefix: "po",
    markCancelled: (tx) => markCancelled(id, userId, reason, tx),
  });
}