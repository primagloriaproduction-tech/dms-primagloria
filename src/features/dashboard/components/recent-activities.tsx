import Link from "next/link";
import { describeAuditDetail, describeDocumentAction } from "@/features/audit/audit.labels";
import { formatDateTime } from "@/lib/format-date";
import type { findRecentActivities } from "../dashboard.query";

type Props = { activities: Awaited<ReturnType<typeof findRecentActivities>> };

export function RecentActivities({ activities }: Props) {
  return (
    <section className="rounded-lg border bg-background p-5">
      <h2 className="mb-3 font-medium">Aktivitas terbaru</h2>
      <ol className="space-y-3 text-sm">
        {activities.map((activity) => {
          const detail = describeAuditDetail(activity.metadata);
          return (
            <li key={activity.id}>
              <p>
                {describeDocumentAction(activity.action)}
                {activity.document ? (
                  <>
                    {": "}
                    <Link href={activity.document.href} className="font-medium hover:underline">
                      {activity.document.label}
                    </Link>
                  </>
                ) : null}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDateTime(activity.createdAt)}
                {activity.user ? ` oleh ${activity.user.name}` : ""}
              </p>
              {detail ? <p className="text-xs text-muted-foreground">{detail}</p> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}