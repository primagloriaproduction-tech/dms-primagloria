import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/data-table/pagination";
import { buttonVariants } from "@/components/ui/button";
import { PartyFilterBar } from "@/features/parties/components/party-filter-bar";
import { PartyTable } from "@/features/parties/components/party-table";
import { parsePartyFilters } from "@/features/parties/party.filters";
import { listParties } from "@/features/parties/services/party.service";
import { parsePage } from "@/lib/pagination";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Vendor & Customer" };

type SearchParams = Record<string, string | string[] | undefined>;

export default async function PartiesPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  await requireUser();

  const params = await searchParams;
  const filters = parsePartyFilters(params);
  const { items, pagination } = await listParties(filters, parsePage(params.page));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold">Vendor & Customer</h1>
          <p className="text-sm text-muted-foreground">
            Data master pihak yang dipakai pada dokumen PO dan BAST.
          </p>
        </div>
        <Link href="/parties/new" className={buttonVariants()}>
          Tambah
        </Link>
      </div>

      <PartyFilterBar filters={filters} />
      <PartyTable items={items} />
      <Pagination
        basePath="/parties"
        query={{ q: filters.search, role: filters.role, status: filters.status }}
        page={pagination.page}
        totalPages={pagination.totalPages}
        total={pagination.total}
      />
    </div>
  );
}