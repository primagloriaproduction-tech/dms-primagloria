import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/data-table/pagination";
import { buttonVariants } from "@/components/ui/button";
import { PoTable } from "@/features/purchase-order/components/po-table";
import { listPurchaseOrders } from "@/features/purchase-order/services/po-query.service";
import { parsePage } from "@/lib/pagination";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Purchase Order" };

export default async function PurchaseOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  await requireUser();

  const { page } = await searchParams;
  const { items, pagination } = await listPurchaseOrders({ search: "" }, parsePage(page));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Purchase Order</h1>
          <p className="text-sm text-muted-foreground">Daftar dokumen PO barang dan jasa.</p>
        </div>
        <Link href="/purchase-orders/new" className={buttonVariants()}>
          Buat Purchase Order
        </Link>
      </div>

      <PoTable items={items} />
      <Pagination
        basePath="/purchase-orders"
        query={{}}
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
      />
    </div>
  );
}