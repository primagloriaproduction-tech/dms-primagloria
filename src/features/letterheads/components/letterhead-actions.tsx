"use client";

import { useTransition } from "react";
import { toast } from "sonner";
import { ActiveToggleButton } from "@/components/forms/active-toggle-button";
import { Button } from "@/components/ui/button";
import type { ActionResult } from "@/lib/action-result";
import {
  deleteLetterheadAction,
  setLetterheadActiveAction,
  setLetterheadDefaultAction,
} from "../actions/letterhead.actions";
import type { LetterheadView } from "../letterhead.types";

export function LetterheadActions({ letterhead }: { letterhead: LetterheadView }) {
  const [isPending, startTransition] = useTransition();

  const isUsed = (letterhead.usageCount ?? 0) > 0;
  const canBecomeDefault = letterhead.isActive && letterhead.scope === "LIBRARY";

  function run(task: () => Promise<ActionResult>, successMessage: string) {
    startTransition(async () => {
      const result = await task();
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(successMessage);
    });
  }

  function handleToggleDefault() {
    const next = !letterhead.isDefault;
    run(
      () => setLetterheadDefaultAction(letterhead.id, next),
      next ? "Dijadikan kop default." : "Status default dilepas.",
    );
  }

  function handleDelete() {
    if (!window.confirm(`Hapus kop "${letterhead.name}"? File gambar ikut dihapus dan tidak dapat dikembalikan.`)) {
      return;
    }
    run(() => deleteLetterheadAction(letterhead.id), "Kop dihapus.");
  }

  return (
    <div className="flex flex-wrap items-center gap-1">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={isPending || (!letterhead.isDefault && !canBecomeDefault)}
        onClick={handleToggleDefault}
      >
        {letterhead.isDefault ? "Lepas default" : "Jadikan default"}
      </Button>

      <ActiveToggleButton
        itemName={letterhead.name}
        isActive={letterhead.isActive}
        action={(isActive) => setLetterheadActiveAction(letterhead.id, isActive)}
      />

      <Button
        type="button"
        variant="ghost"
        size="sm"
        disabled={isPending || isUsed}
        title={isUsed ? "Kop dipakai dokumen BAST dan tidak dapat dihapus" : undefined}
        onClick={handleDelete}
      >
        Hapus
      </Button>
    </div>
  );
}