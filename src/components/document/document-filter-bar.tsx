import Form from "next/form";
import Link from "next/link";
import { NativeSelect } from "@/components/forms/native-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DOCUMENT_STATUSES, DOCUMENT_STATUS_LABELS } from "@/features/documents/document.constants";
import type { DocumentFilters } from "@/features/documents/document.filters";

type Props = {
  basePath: string;
  filters: DocumentFilters<string>;
  typeLabels: Record<string, string>;
  searchPlaceholder: string;
};

export function DocumentFilterBar({ basePath, filters, typeLabels, searchPlaceholder }: Props) {
  return (
    // key: isian ikut direset saat URL berubah, misalnya lewat tombol Reset.
    <Form key={JSON.stringify(filters)} action={basePath} className="flex flex-wrap items-end gap-3">
      <Input
        name="q"
        aria-label="Cari"
        placeholder={searchPlaceholder}
        defaultValue={filters.search}
        className="w-64"
      />
      <NativeSelect name="type" aria-label="Jenis" defaultValue={filters.type ?? ""}>
        <option value="">Semua jenis</option>
        {Object.entries(typeLabels).map(([value, label]) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </NativeSelect>
      <NativeSelect name="status" aria-label="Status" defaultValue={filters.status ?? ""}>
        <option value="">Semua status</option>
        {DOCUMENT_STATUSES.map((status) => (
          <option key={status} value={status}>{DOCUMENT_STATUS_LABELS[status]}</option>
        ))}
      </NativeSelect>
      <label className="space-y-1 text-xs text-muted-foreground">
        Dari tanggal
        <Input type="date" name="from" defaultValue={filters.from} />
      </label>
      <label className="space-y-1 text-xs text-muted-foreground">
        Sampai tanggal
        <Input type="date" name="to" defaultValue={filters.to} />
      </label>
      <Button type="submit">Terapkan</Button>
      <Link href={basePath} className={buttonVariants({ variant: "ghost" })}>Reset</Link>
    </Form>
  );
}