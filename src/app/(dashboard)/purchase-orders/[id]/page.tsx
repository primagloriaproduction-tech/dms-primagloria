import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StatusBadge } from "@/components/document/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { parseCompanySnapshot } from "@/features/company/company-snapshot";
import { PoDetail } from "@/features/purchase-order/components/po-detail";
import { RetryIssueButton } from "@/features/purchase-order/components/retry-issue-button";
import { buildPoPdfData } from "@/features/purchase-order/pdf/po-pdf.data";
import { PO_TYPE_LABELS } from "@/features/purchase-order/po.constants";
import { isIssuingStale } from "@/features/documents/issuing/issuing.rules";
import { getPurchaseOrderDetail } from "@/features/purchase-order/services/po-query.service";
import { formatDateTime } from "@/lib/format-date";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Detail Purchase Order" };

export default async function PurchaseOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await requireUser();

  const { id } = await params;
  const po = await getPurchaseOrderDetail(id);
  if (!po) notFound();
  if (po.status === "DRAFT") redirect(`/purchase-orders/${po.id}/edit`);

  // Dokumen di luar DRAFT selalu punya snapshot perusahaan.
  const company = parseCompanySnapshot(po.companySnapshot);
  const data = buildPoPdfData(po, company, { isDraft: false });

  const pdfUrl = `/api/documents/purchase-orders/${po.id}/pdf`;
  const hasArchive = po.status === "ISSUED" || po.status === "CANCELLED";
  const isStuck = po.status === "ISSUING" && isIssuingStale(po.issuingStartedAt, new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">{data.documentNumberText}</h1>
            <StatusBadge status={po.status} />
          </div>
          <p className="text-sm text-muted-foreground">Purchase Order {PO_TYPE_LABELS[po.type]}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/purchase-orders" className={buttonVariants({ variant: "ghost" })}>
            Kembali
          </Link>
          {hasArchive ? (
            <>
              <a href={pdfUrl} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
                Lihat PDF
              </a>
              <a href={`${pdfUrl}?download=1`} className={buttonVariants()}>
                Unduh PDF
              </a>
            </>
          ) : null}
        </div>
      </div>

      {po.status === "ISSUING" ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
          <p>
            {isStuck
              ? "Proses penerbitan tampaknya terhenti. Anda dapat mencoba menerbitkan ulang dengan nomor yang sama."
              : "Dokumen sedang diterbitkan. Muat ulang halaman beberapa saat lagi."}
          </p>
          {isStuck ? <RetryIssueButton poId={po.id} /> : null}
        </div>
      ) : null}

      <PoDetail
        data={data}
        typeLabel={PO_TYPE_LABELS[po.type]}
        createdBy={po.createdBy.name}
        issuedAtText={po.issuedAt ? formatDateTime(po.issuedAt) : null}
      />
    </div>
  );
}