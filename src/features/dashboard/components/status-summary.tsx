import Link from "next/link";
import {
  DOCUMENT_STATUSES,
  DOCUMENT_STATUS_LABELS,
} from "@/features/documents/document.constants";
import type { StatusCounts } from "../dashboard.utils";

type Props = { title: string; basePath: string; counts: StatusCounts };

export function StatusSummary({ title, basePath, counts }: Props) {
  return (
    <section className="rounded-lg border bg-background p-5">
      <h2 className="mb-3 font-medium">{title}</h2>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {DOCUMENT_STATUSES.map((status) => (
          <li key={status}>
            <Link
              href={`${basePath}?status=${status}`}
              className="block rounded-md border p-3 hover:bg-muted"
            >
              <span className="block text-2xl font-semibold">{counts[status]}</span>
              <span className="text-xs text-muted-foreground">
                {DOCUMENT_STATUS_LABELS[status]}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}