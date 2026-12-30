import type { Metadata } from "next";
import Link from "next/link";
import { Inbox } from "lucide-react";
import { EmptyState } from "@/components/document/empty-state";
import { buttonVariants } from "@/components/ui/button";
import { RecentActivities } from "@/features/dashboard/components/recent-activities";
import { RecentDocuments } from "@/features/dashboard/components/recent-documents";
import { StatusSummary } from "@/features/dashboard/components/status-summary";
import {
  findRecentActivities,
  findRecentDocuments,
  getStatusSummary,
} from "@/features/dashboard/dashboard.query";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [summary, documents, activities] = await Promise.all([
    getStatusSummary(),
    findRecentDocuments(),
    findRecentActivities(),
  ]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Selamat datang, {user.name}.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/purchase-orders/new" className={buttonVariants()}>
            Buat Purchase Order
          </Link>
          <Link href="/bast/new" className={buttonVariants({ variant: "outline" })}>
            Buat BAST
          </Link>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <StatusSummary title="Purchase Order" basePath="/purchase-orders" counts={summary.po} />
        <StatusSummary title="BAST" basePath="/bast" counts={summary.bast} />
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-2">
        {documents.length > 0 ? (
          <RecentDocuments documents={documents} />
        ) : (
          <EmptyState
            icon={Inbox}
            title="Belum ada dokumen"
            description="Dokumen terbaru akan tampil di sini setelah dokumen pertama dibuat."
          />
        )}
        <RecentActivities activities={activities} />
      </div>
    </div>
  );
}