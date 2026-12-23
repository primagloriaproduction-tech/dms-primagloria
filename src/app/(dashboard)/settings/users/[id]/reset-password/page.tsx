import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ResetPasswordForm } from "@/features/users/components/reset-password-form";
import { findUser } from "@/features/users/services/user.service";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Reset Password" };

export default async function ResetPasswordPage({ params }: { params: Promise<{ id: string }> }) {
  const currentUser = await requireUser();
  const { id } = await params;

  if (id === currentUser.id) redirect("/settings/password");

  const user = await findUser(id);
  if (!user) notFound();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Reset Password</h1>
        <p className="text-sm text-muted-foreground">
          {user.name} ({user.email})
        </p>
      </div>
      <ResetPasswordForm userId={user.id} />
    </div>
  );
}