import Link from "next/link";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { StatusBadge } from "@/components/document/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatLongDate } from "@/lib/format-date";
import { BAST_TYPE_LABELS } from "../bast.constants";
import type { BastListItem } from "../bast.types";

const columns: Column<BastListItem>[] = [
  {
    key: "number",
    header: "Nomor",
    cell: (bast) =>
      bast.documentNumber ? (
        <span className="font-medium">{bast.documentNumber}</span>
      ) : (
        <span className="text-muted-foreground">Belum bernomor</span>
      ),
  },
  { key: "type", header: "Jenis", cell: (bast) => BAST_TYPE_LABELS[bast.type] },
  { key: "handover", header: "Penyerah", cell: (bast) => bast.handoverName },
  { key: "receiver", header: "Penerima", cell: (bast) => bast.receiverName },
  { key: "date", header: "Tanggal", cell: (bast) => formatLongDate(bast.documentDate) },
  { key: "status", header: "Status", cell: (bast) => <StatusBadge status={bast.status} /> },
  {
    key: "actions",
    header: "",
    className: "text-right",
    cell: (bast) => (
      <Link
        href={bast.status === "DRAFT" ? `/bast/${bast.id}/edit` : `/bast/${bast.id}`}
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        {bast.status === "DRAFT" ? "Ubah" : "Detail"}
      </Link>
    ),
  },
];

export function BastTable({ items, emptyMessage }: { items: BastListItem[]; emptyMessage?: string }) {
  return (
    <DataTable
      columns={columns}
      rows={items}
      getRowKey={(bast) => bast.id}
      emptyMessage={emptyMessage ?? "Belum ada BAST. Klik Buat BAST untuk memulai."}
    />
  );
}