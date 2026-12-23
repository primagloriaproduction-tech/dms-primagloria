import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/data-table/pagination";
import { buttonVariants } from "@/components/ui/button";
import { UserTable } from "@/features/users/components/user-table";
import { listUsers } from "@/features/users/services/user.service";
import { parsePage } from "@/lib/pagination";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Pengguna" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const currentUser = await requireUser();
  const { page } = await searchParams;
  const { items, pagination } = await listUsers(parsePage(page));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Pengguna</h1>
          <p className="text-sm text-muted-foreground">Akun admin yang dapat masuk ke aplikasi.</p>
        </div>
        <Link href="/settings/users/new" className={buttonVariants()}>
          Tambah pengguna
        </Link>
      </div>

      <UserTable items={items} currentUserId={currentUser.id} />
      <Pagination
        basePath="/settings/users"
        query={{}}
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
      />
    </div>
  );
}