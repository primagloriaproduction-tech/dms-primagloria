import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { StatusBadge } from "@/components/document/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { parseCompanySnapshot } from "@/features/company/company-snapshot";
import { PoDetail } from "@/features/purchase-order/components/po-detail";
import { buildPoPdfData } from "@/features/purchase-order/pdf/po-pdf.data";
import { PO_TYPE_LABELS } from "@/features/purchase-order/po.constants";
import { isIssuingStale } from "@/features/documents/issuing/issuing.rules";
import { getPurchaseOrderDetail } from "@/features/purchase-order/services/po-query.service";
import { formatDateTime } from "@/lib/format-date";
import { requireUser } from "@/server/auth/dal";
import { ArchiveLinks } from "@/components/document/archive-links";
import { IssuingNotice } from "@/components/document/issuing-notice";
import { cancelPoAction,createPoReplacementAction, retryIssuePoAction } from "@/features/purchase-order/actions/po.actions";
import { CancelledNotice } from "@/components/document/cancelled-notice";
import { CancelDocumentPanel } from "@/components/document/cancel-document-panel";
import { ReplacementSection } from "@/components/document/replacement-section";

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
          {hasArchive ? <ArchiveLinks pdfUrl={pdfUrl} /> : null}
        </div>
      </div>

      {po.status === "ISSUING" ? (
        <IssuingNotice isStuck={isStuck} retry={retryIssuePoAction.bind(null, po.id)} />
      ) : null}

      {po.status === "CANCELLED" ? (
        <CancelledNotice
          reason={po.cancelReason}
          cancelledAtText={po.cancelledAt ? formatDateTime(po.cancelledAt) : null}
        />
      ) : null}

      {po.status === "ISSUED" ? (
        <CancelDocumentPanel cancel={cancelPoAction.bind(null, po.id)} />
      ) : null}

      <ReplacementSection
        basePath="/purchase-orders"
        replaces={po.replaces}
        replacedBy={po.replacedBy}
        create={
          po.status === "CANCELLED" ? createPoReplacementAction.bind(null, po.id) : undefined
        }
      />

      <PoDetail
        data={data}
        typeLabel={PO_TYPE_LABELS[po.type]}
        createdBy={po.createdBy.name}
        issuedAtText={po.issuedAt ? formatDateTime(po.issuedAt) : null}
      />
    </div>
  );
}