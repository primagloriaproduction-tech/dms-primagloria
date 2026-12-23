"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { recordAudit } from "@/features/audit/audit.service";
import { auth } from "@/server/auth/auth";
import { getCurrentUser } from "@/server/auth/dal";

export async function logoutAction() {
  const user = await getCurrentUser();

  await auth.api.signOut({ headers: await headers() });

  if (user) {
    await recordAudit({
      userId: user.id,
      action: "auth.logout",
      entityType: "User",
      entityId: user.id,
    });
  }

  redirect("/login");
}