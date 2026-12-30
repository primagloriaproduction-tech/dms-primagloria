import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArchiveLinks } from "@/components/document/archive-links";
import { IssuingNotice } from "@/components/document/issuing-notice";
import { StatusBadge } from "@/components/document/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { cancelBastAction, createBastReplacementAction, retryIssueBastAction } from "@/features/bast/actions/bast.actions";
import { BAST_TYPE_LABELS } from "@/features/bast/bast.constants";
import { BastDetail } from "@/features/bast/components/bast-detail";
import { buildBastPdfData } from "@/features/bast/pdf/bast-pdf.data";
import { getBastDetail } from "@/features/bast/services/bast-query.service";
import { parseCompanySnapshot } from "@/features/company/company-snapshot";
import { isIssuingStale } from "@/features/documents/issuing/issuing.rules";
import { formatDateTime } from "@/lib/format-date";
import { requireUser } from "@/server/auth/dal";
import { CancelDocumentPanel } from "@/components/document/cancel-document-panel";
import { CancelledNotice } from "@/components/document/cancelled-notice";
import { ReplacementSection } from "@/components/document/replacement-section";
import { findEntityHistory } from "@/features/audit/audit.query";
import { DocumentHistory } from "@/components/document/document-history";

export const metadata: Metadata = { title: "Detail BAST" };

export default async function BastDetailPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();

  const { id } = await params;
  const bast = await getBastDetail(id);
  if (!bast) notFound();
  if (bast.status === "DRAFT") redirect(`/bast/${bast.id}/edit`);
  const history = await findEntityHistory("BastDocument", bast.id);
  const company = parseCompanySnapshot(bast.companySnapshot);
  const data = buildBastPdfData(bast, company, { isDraft: false });
  const hasArchive = bast.status === "ISSUED" || bast.status === "CANCELLED";
  const isStuck = bast.status === "ISSUING" && isIssuingStale(bast.issuingStartedAt, new Date());

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">{data.documentNumberText}</h1>
            <StatusBadge status={bast.status} />
          </div>
          <p className="text-sm text-muted-foreground">BAST {BAST_TYPE_LABELS[bast.type]}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link href="/bast" className={buttonVariants({ variant: "ghost" })}>
            Kembali
          </Link>
          {hasArchive ? <ArchiveLinks pdfUrl={`/api/documents/bast/${bast.id}/pdf`} /> : null}
        </div>
      </div>

      {bast.status === "ISSUING" ? (
        <IssuingNotice isStuck={isStuck} retry={retryIssueBastAction.bind(null, bast.id)} />
      ) : null}

      {bast.status === "CANCELLED" ? (
        <CancelledNotice
          reason={bast.cancelReason}
          cancelledAtText={bast.cancelledAt ? formatDateTime(bast.cancelledAt) : null}
        />
      ) : null}

      {bast.status === "ISSUED" ? (
        <CancelDocumentPanel cancel={cancelBastAction.bind(null, bast.id)} />
      ) : null}

      <ReplacementSection
        basePath="/bast"
        replaces={bast.replaces}
        replacedBy={bast.replacedBy}
        create={
          bast.status === "CANCELLED" ? createBastReplacementAction.bind(null, bast.id) : undefined
        }
      />

      <BastDetail
        data={data}
        createdBy={bast.createdBy.name}
        issuedAtText={bast.issuedAt ? formatDateTime(bast.issuedAt) : null}
      />
  
      <DocumentHistory entries={history} />
    </div>
  );
}