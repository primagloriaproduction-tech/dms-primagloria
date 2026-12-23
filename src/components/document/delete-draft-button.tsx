"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  /** Nama yang ditampilkan pada dialog konfirmasi. */
  label: string;
  /** Server Action yang sudah di-bind ke id, mis. `deletePoDraftAction.bind(null, id)`. */
  action: () => Promise<ActionResult>;
  redirectTo: string;
};

export function DeleteDraftButton({ label, action, redirectTo }: Props) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (!window.confirm(`Hapus draft ${label}? Tindakan ini tidak dapat dibatalkan.`)) return;

    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success("Draft dihapus.");
      router.push(redirectTo);
    });
  }

  return (
    <Button type="button" variant="destructive" onClick={handleClick} disabled={isPending}>
      Hapus draft
    </Button>
  );
}