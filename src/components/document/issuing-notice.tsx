"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

type RetryResult =
  | { ok: true; data: { documentNumber: string } }
  | { ok: false; message: string };

type Props = { isStuck: boolean; retry: () => Promise<RetryResult> };

export function IssuingNotice({ isStuck, retry }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleRetry() {
    startTransition(async () => {
      const result = await retry();
      if (result.ok) toast.success(`Dokumen terbit dengan nomor ${result.data.documentNumber}.`);
      else toast.error(result.message);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
      <p>
        {isStuck
          ? "Proses penerbitan tampaknya terhenti. Anda dapat mencoba menerbitkan ulang dengan nomor yang sama."
          : "Dokumen sedang diterbitkan. Muat ulang halaman beberapa saat lagi."}
      </p>
      {isStuck ? (
        <Button type="button" onClick={handleRetry} disabled={isPending}>
          {isPending ? "Memproses..." : "Coba terbitkan ulang"}
        </Button>
      ) : null}
    </div>
  );
}