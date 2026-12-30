"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cancelReasonSchema } from "@/features/documents/cancellation/cancel-reason";

type Props = {
  cancel: (reason: string) => Promise<{ ok: true } | { ok: false; message: string }>;
};

export function CancelDocumentPanel({ cancel }: Props) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleConfirm() {
    const parsed = cancelReasonSchema.safeParse(reason);
    if (!parsed.success) {
      setError(parsed.error.issues[0].message);
      return;
    }

    startTransition(async () => {
      const result = await cancel(parsed.data);
      if (result.ok) toast.success("Dokumen dibatalkan.");
      else toast.error(result.message);
      router.refresh();
    });
  }

  if (!isOpen) {
    return (
      <Button type="button" variant="outline" onClick={() => setIsOpen(true)}>
        Batalkan dokumen
      </Button>
    );
  }

  return (
    <div className="w-full space-y-3 rounded-md border border-destructive/40 p-4">
      <p className="text-sm font-medium">
        Pembatalan tidak dapat diurungkan. Nomor dokumen tidak akan dipakai lagi.
      </p>
      <Textarea
        aria-label="Alasan pembatalan"
        placeholder="Alasan pembatalan"
        rows={3}
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex gap-2">
        <Button type="button" variant="destructive" onClick={handleConfirm} disabled={isPending}>
          {isPending ? "Memproses..." : "Ya, batalkan"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => setIsOpen(false)} disabled={isPending}>
          Tutup
        </Button>
      </div>
    </div>
  );
}