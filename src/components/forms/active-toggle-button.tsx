"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";

type Props = {
  itemName: string;
  isActive: boolean;
  /** Server Action yang sudah di-bind ke id, mis. `setPartyActiveAction.bind(null, id)`. */
  action: (isActive: boolean) => Promise<ActionResult>;
};

export function ActiveToggleButton({ itemName, isActive, action }: Props) {
  const [isPending, startTransition] = useTransition();

  function handleClick() {
    if (isActive && !window.confirm(`Nonaktifkan "${itemName}"?`)) return;

    startTransition(async () => {
      const result = await action(!isActive);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(isActive ? "Berhasil dinonaktifkan." : "Berhasil diaktifkan kembali.");
    });
  }

  return (
    <Button variant="ghost" size="sm" onClick={handleClick} disabled={isPending}>
      {isActive ? "Nonaktifkan" : "Aktifkan"}
    </Button>
  );
}