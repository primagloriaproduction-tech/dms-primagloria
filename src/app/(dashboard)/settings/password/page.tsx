import type { Metadata } from "next";
import { ChangePasswordForm } from "@/features/users/components/change-password-form";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Ubah Password" };

export default async function ChangePasswordPage() {
  await requireUser();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Ubah Password</h1>
        <p className="text-sm text-muted-foreground">
          Setelah password diubah, Anda perlu masuk kembali di semua perangkat.
        </p>
      </div>
      <ChangePasswordForm />
    </div>
  );
}