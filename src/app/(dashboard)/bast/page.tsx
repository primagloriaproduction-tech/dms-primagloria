import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/data-table/pagination";
import { buttonVariants } from "@/components/ui/button";
import { BastTable } from "@/features/bast/components/bast-table";
import { listBasts } from "@/features/bast/services/bast-query.service";
import { parsePage } from "@/lib/pagination";
import { requireUser } from "@/server/auth/dal";
import { BAST_TYPE_LABELS, BAST_TYPES,  } from "@/features/bast/bast.constants";
import { parseDocumentFilters, SearchParams, isFiltered } from "@/features/documents/document.filters";
import { DocumentFilterBar } from "@/components/document/document-filter-bar";

export const metadata: Metadata = { title: "BAST" };

export default async function BastListPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();

  const params = await searchParams;
  const filters = parseDocumentFilters(params, BAST_TYPES);
  const { items, pagination } = await listBasts(filters, parsePage(params.page));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">BAST</h1>
          <p className="text-sm text-muted-foreground">
            Berita Acara Serah Terima untuk barang, pekerjaan, dan jasa.
          </p>
        </div>
        <Link href="/bast/new" className={buttonVariants()}>
          Buat BAST
        </Link>
      </div>

      <DocumentFilterBar
        basePath="/bast"
        filters={filters}
        typeLabels={BAST_TYPE_LABELS}
        searchPlaceholder="Nomor atau nama pihak"
      />
      <BastTable
        items={items}
        emptyMessage={isFiltered(filters) ? "Tidak ada BAST yang cocok dengan filter." : undefined}
      />
      <Pagination
        basePath="/bast"
        query={{}}
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
      />
    </div>
  );
}