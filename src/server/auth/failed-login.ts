import { z } from "zod";
import type { AuditInput } from "@/features/audit/audit.service";

// Hanya email yang dibaca. Field lain (termasuk password) dibuang oleh Zod.
const attemptSchema = z.object({ email: z.email().max(254) });

export function buildFailedLoginAudit(body: unknown, headers?: Headers): AuditInput {
  const attempt = attemptSchema.safeParse(body);
  const forwardedFor = headers?.get("x-forwarded-for")?.split(",")[0]?.trim();

  return {
    action: "auth.login.failed",
    entityType: "User",
    metadata: { email: attempt.success ? attempt.data.email.toLowerCase() : null },
    ipAddress: forwardedFor || null,
  };
}