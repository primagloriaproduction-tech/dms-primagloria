import { describeAuditDetail, describeDocumentAction } from "@/features/audit/audit.labels";
import type { findEntityHistory } from "@/features/audit/audit.query";
import { formatDateTime } from "@/lib/format-date";

type Props = { entries: Awaited<ReturnType<typeof findEntityHistory>> };

export function DocumentHistory({ entries }: Props) {
  if (entries.length === 0) return null;

  return (
    <section className="rounded-lg border bg-background p-5">
      <h2 className="mb-3 font-medium">Riwayat aktivitas</h2>
      <ol className="space-y-3 text-sm">
        {entries.map((entry) => {
          const detail = describeAuditDetail(entry.metadata);
          return (
            <li key={entry.id}>
              <p>{describeDocumentAction(entry.action)}</p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(entry.createdAt)} oleh {entry.user?.name ?? "sistem"}
              </p>
              {detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}