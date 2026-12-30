import "server-only";
import { cancelDocument } from "@/features/documents/cancellation/cancel-document";
import { markBastCancelled } from "../repositories/bast.repository";

export function cancelBast(userId: string, id: string, reason: string) {
  return cancelDocument({
    userId,
    id,
    reason,
    entityType: "BastDocument",
    auditPrefix: "bast",
    markCancelled: (tx) => markBastCancelled(id, userId, reason, tx),
  });
}