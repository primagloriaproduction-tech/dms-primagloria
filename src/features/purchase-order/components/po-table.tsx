import Link from "next/link";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { StatusBadge } from "@/components/document/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { formatLongDate } from "@/lib/format-date";
import { formatIdr } from "@/lib/format-number";
import { PO_TYPE_LABELS } from "../po.constants";
import type { PoListItem } from "../po.types";

const columns: Column<PoListItem>[] = [
  {
    key: "number",
    header: "Nomor",
    cell: (po) =>
      po.documentNumber ? (
        <span className="font-medium">{po.documentNumber}</span>
      ) : (
        <span className="text-muted-foreground">Belum bernomor</span>
      ),
  },
  { key: "type", header: "Jenis", cell: (po) => PO_TYPE_LABELS[po.type] },
  { key: "vendor", header: "Vendor", cell: (po) => po.partyName },
  { key: "date", header: "Tanggal", cell: (po) => formatLongDate(po.documentDate) },
  { key: "status", header: "Status", cell: (po) => <StatusBadge status={po.status} /> },
  {
    key: "total",
    header: "Total",
    className: "text-right tabular-nums",
    cell: (po) => formatIdr(po.grandTotal.toFixed(2)),
  },
  {
    key: "actions",
    header: "",
    className: "text-right",
    cell: (po) => (
      <Link
        href={po.status === "DRAFT" ? `/purchase-orders/${po.id}/edit` : `/purchase-orders/${po.id}`}
        className={buttonVariants({ variant: "ghost", size: "sm" })}
      >
        {po.status === "DRAFT" ? "Ubah" : "Detail"}
      </Link>
    ),
  },
];

export function PoTable({ items, emptyMessage }: { items: PoListItem[]; emptyMessage?: string }) {
  return (
    <DataTable
      columns={columns}
      rows={items}
      getRowKey={(po) => po.id}
      emptyMessage={emptyMessage ?? "Belum ada Purchase Order. Klik Buat Purchase Order untuk memulai."}
    />
  );
}