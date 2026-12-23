import { DataTable, type Column } from "@/components/data-table/data-table";
import type { PoPdfData, PoPdfItem } from "../pdf/po-pdf.types";

function buildColumns(data: PoPdfData): Column<PoPdfItem>[] {
  const columns: Column<PoPdfItem>[] = [
    { key: "no", header: "No.", className: "w-12", cell: (item) => item.no },
    {
      key: "description",
      header: "Deskripsi",
      cell: (item) => (
        <div>
          <p className="font-medium">{item.name}</p>
          {item.description ? (
            <p className="text-xs text-muted-foreground">{item.description}</p>
          ) : null}
        </div>
      ),
    },
    { key: "qty", header: "Qty", className: "text-right", cell: (item) => item.quantityText },
    {
      key: "price",
      header: "Harga satuan",
      className: "text-right tabular-nums",
      cell: (item) => item.unitPriceText,
    },
  ];

  if (data.showDiscountColumn) {
    columns.push({
      key: "discount",
      header: "Diskon",
      className: "text-right tabular-nums",
      cell: (item) => (
        <>
          {item.discountText}
          {item.discountNote ? (
            <span className="block text-xs text-muted-foreground">{item.discountNote}</span>
          ) : null}
        </>
      ),
    });
  }

  if (data.showTaxColumn) {
    columns.push({
      key: "tax",
      header: "Pajak",
      className: "text-right tabular-nums",
      cell: (item) => (
        <>
          {item.taxText}
          {item.taxNote ? (
            <span className="block text-xs text-muted-foreground">{item.taxNote}</span>
          ) : null}
        </>
      ),
    });
  }

  columns.push({
    key: "total",
    header: "Jumlah",
    className: "text-right tabular-nums",
    cell: (item) => item.totalText,
  });

  return columns;
}

function InfoItem({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-sm">{children ?? "-"}</dd>
    </div>
  );
}

type Props = {
  data: PoPdfData;
  typeLabel: string;
  createdBy: string;
  issuedAtText: string | null;
};

export function PoDetail({ data, typeLabel, createdBy, issuedAtText }: Props) {
  return (
    <div className="space-y-6">
      <section className="grid gap-4 rounded-lg border bg-background p-5 sm:grid-cols-2 lg:grid-cols-4">
        <dl className="contents">
          <InfoItem label="Jenis">{typeLabel}</InfoItem>
          <InfoItem label="Tanggal PO">{data.dateText}</InfoItem>
          <InfoItem label="Referensi">{data.reference}</InfoItem>
          <InfoItem label={data.deliveryLabel}>{data.deliveryText}</InfoItem>
          <InfoItem label="Dibuat oleh">{createdBy}</InfoItem>
          <InfoItem label="Diterbitkan pada">{issuedAtText}</InfoItem>
        </dl>
      </section>

      <section className="rounded-lg border bg-background p-5">
        <h2 className="mb-2 font-medium">Vendor</h2>
        <p className="whitespace-pre-line text-sm font-medium">{data.vendorNameText}</p>
        {data.vendorAddressText ? (
          <p className="text-sm text-muted-foreground">{data.vendorAddressText}</p>
        ) : null}
        <p className="text-sm text-muted-foreground">
          {[data.vendorPhone, data.vendorEmail].filter(Boolean).join(" · ")}
        </p>
      </section>

      <DataTable columns={buildColumns(data)} rows={data.items} getRowKey={(item) => String(item.no)} />

      <div className="flex flex-wrap justify-between gap-6">
        <div className="max-w-xl space-y-4 text-sm">
          {data.notes ? (
            <div>
              <h3 className="font-medium">Instruksi khusus</h3>
              <p className="whitespace-pre-line text-muted-foreground">{data.notes}</p>
            </div>
          ) : null}
          {data.terms ? (
            <div>
              <h3 className="font-medium">Syarat dan ketentuan</h3>
              <p className="whitespace-pre-line text-muted-foreground">{data.terms}</p>
            </div>
          ) : null}
        </div>

        <dl className="w-full max-w-xs space-y-1 text-sm">
          {data.totals.map((row) => (
            <div
              key={row.label}
              className={
                row.emphasized
                  ? "flex justify-between border-t pt-2 font-semibold"
                  : "flex justify-between"
              }
            >
              <dt>{row.label}</dt>
              <dd className="tabular-nums">{row.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}