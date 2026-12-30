import Link from "next/link";
import { StatusBadge } from "@/components/document/status-badge";
import type { findRecentDocuments } from "../dashboard.query";

type Props = { documents: Awaited<ReturnType<typeof findRecentDocuments>> };

export function RecentDocuments({ documents }: Props) {
  return (
    <section className="rounded-lg border bg-background p-5">
      <h2 className="mb-3 font-medium">Dokumen terbaru</h2>
      <ul className="divide-y text-sm">
        {documents.map((document) => (
          <li key={document.id} className="flex items-center justify-between gap-3 py-2">
            <div className="min-w-0">
              <Link href={document.href} className="font-medium hover:underline">
                {document.kind} {document.documentNumber ?? "(draft)"}
              </Link>
              <p className="truncate text-xs text-muted-foreground">{document.party}</p>
            </div>
            <StatusBadge status={document.status} />
          </li>
        ))}
      </ul>
    </section>
  );
}