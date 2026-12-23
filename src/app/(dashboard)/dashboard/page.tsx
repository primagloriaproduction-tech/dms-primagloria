import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/document/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Selamat datang, {user.name}.</p>
        </div>
        <div className="flex gap-2">
          {/* Diaktifkan di Phase 3 dan 4 */}
          <Link href="/purchase-orders/new" className={buttonVariants()}>
            Buat Purchase Order
          </Link>
          <Link href="/bast/new" className={buttonVariants({ variant: "outline" })}>
            Buat BAST
          </Link>
        </div>
      </div>

      <EmptyState
        icon={Inbox}
        title="Belum ada dokumen"
        description="Statistik, dokumen terbaru, dan aktivitas akan tampil di sini setelah dokumen pertama dibuat."
      />
    </div>
  );
}