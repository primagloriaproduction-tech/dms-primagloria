import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Props = {
  basePath: string;
  /** Query aktif (search, filter, dll.) yang dipertahankan saat pindah halaman. */
  query: Record<string, string | undefined>;
  page: number;
  totalPages: number;
  total: number;
};

function buildHref(basePath: string, query: Props["query"], page: number) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value && key !== "page") params.set(key, value);
  }
  if (page > 1) params.set("page", String(page));

  const queryString = params.toString();
  return queryString ? `${basePath}?${queryString}` : basePath;
}

function PageLink({
  href,
  disabled,
  children,
}: {
  href: string;
  disabled: boolean;
  children: React.ReactNode;
}) {
  const className = buttonVariants({ variant: "outline", size: "sm" });

  if (disabled) {
    return (
      <span aria-disabled="true" className={cn(className, "pointer-events-none opacity-50")}>
        {children}
      </span>
    );
  }
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}

export function Pagination({ basePath, query, page, totalPages, total }: Props) {
  if (total === 0) return null;

  return (
    <div className="flex items-center justify-between gap-4 pt-4 text-sm text-muted-foreground">
      <p>
        {total} data · Halaman {page} dari {totalPages}
      </p>
      <div className="flex gap-2">
        <PageLink href={buildHref(basePath, query, page - 1)} disabled={page <= 1}>
          <ChevronLeft className="size-4" /> Sebelumnya
        </PageLink>
        <PageLink href={buildHref(basePath, query, page + 1)} disabled={page >= totalPages}>
          Berikutnya <ChevronRight className="size-4" />
        </PageLink>
      </div>
    </div>
  );
}