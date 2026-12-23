import type { Metadata } from "next";
import { UserCreateForm } from "@/features/users/components/user-create-form";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Tambah Pengguna" };

export default async function NewUserPage() {
  await requireUser();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Tambah Pengguna</h1>
      <UserCreateForm />
    </div>
  );
}