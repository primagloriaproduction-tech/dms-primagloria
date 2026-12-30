"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type LinkedDocument = { id: string; documentNumber: string | null } | null;

type Props = {
  basePath: string;
  replaces: LinkedDocument;
  replacedBy: LinkedDocument;
  /** Diisi hanya bila dokumen ini boleh dibuatkan pengganti. */
  create?: () => Promise<{ ok: true; data: { id: string } } | { ok: false; message: string }>;
};

export function ReplacementSection({ basePath, replaces, replacedBy, create }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const canCreate = create !== undefined && replacedBy === null;

  if (!replaces && !replacedBy && !canCreate) return null;

  function handleCreate() {
    startTransition(async () => {
      const result = await create!();
      if (result.ok) router.push(`${basePath}/${result.data.id}/edit`);
      else toast.error(result.message);
    });
  }

  const link = (label: string, document: NonNullable<LinkedDocument>) => (
    <p>
      {label}{" "}
      <Link href={`${basePath}/${document.id}`} className="font-medium underline">
        {document.documentNumber ?? "draft belum bernomor"}
      </Link>
    </p>
  );

  return (
    <div className="space-y-2 rounded-md border p-4 text-sm">
      {replaces ? link("Menggantikan", replaces) : null}
      {replacedBy ? link("Digantikan oleh", replacedBy) : null}
      {canCreate ? (
        <Button type="button" onClick={handleCreate} disabled={isPending}>
          {isPending ? "Memproses..." : "Buat dokumen pengganti"}
        </Button>
      ) : null}
    </div>
  );
}