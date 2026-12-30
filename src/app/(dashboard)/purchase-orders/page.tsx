import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/data-table/pagination";
import { buttonVariants } from "@/components/ui/button";
import { PoTable } from "@/features/purchase-order/components/po-table";
import { listPurchaseOrders } from "@/features/purchase-order/services/po-query.service";
import { parsePage } from "@/lib/pagination";
import { requireUser } from "@/server/auth/dal";
import { PO_TYPE_LABELS, PO_TYPES,  } from "@/features/purchase-order/po.constants";
import { parseDocumentFilters, SearchParams, isFiltered } from "@/features/documents/document.filters";
import { DocumentFilterBar } from "@/components/document/document-filter-bar";

export const metadata: Metadata = { title: "Purchase Order" };

export default async function PurchaseOrdersPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();

  const params = await searchParams;
  const filters = parseDocumentFilters(params, PO_TYPES);
  const { items, pagination } = await listPurchaseOrders(filters, parsePage(params.page));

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

      <DocumentFilterBar
        basePath="/purchase-orders"
        filters={filters}
        typeLabels={PO_TYPE_LABELS}
        searchPlaceholder="Nomor atau nama pihak"
      />
      
      <PoTable 
       items={items}
       emptyMessage={isFiltered(filters) ? "Tidak ada Purchase Order yang cocok dengan filter." : undefined}
       />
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