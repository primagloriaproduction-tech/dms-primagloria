"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { retryIssuePoAction } from "../actions/po.actions";

export function RetryIssueButton({ poId }: { poId: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    startTransition(async () => {
      const result = await retryIssuePoAction(poId);
      if (!result.ok) {
        toast.error(result.message);
        router.refresh();
        return;
      }
      toast.success(`Dokumen terbit dengan nomor ${result.data.documentNumber}.`);
      router.refresh();
    });
  }

  return (
    <Button type="button" onClick={handleClick} disabled={isPending}>
      {isPending ? "Memproses..." : "Coba terbitkan ulang"}
    </Button>
  );
}