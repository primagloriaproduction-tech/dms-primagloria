"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applyFieldErrors } from "@/components/forms/apply-field-errors";
import { FormField } from "@/components/forms/form-field";
import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateLetterheadAction } from "../actions/letterhead.actions";
import { LETTERHEAD_ALIGNMENTS, LETTERHEAD_ALIGNMENT_LABELS } from "../letterhead.constants";
import type { LetterheadView } from "../letterhead.types";
import {
  letterheadSettingsSchema,
  type LetterheadSettingsInput,
} from "../schemas/letterhead.schema";
import { LetterheadPagePreview } from "./letterhead-page-preview";

/** Nilai yang sedang diketik bisa kosong atau belum valid; pratinjau memakai nilai terakhir yang sah. */
function numberOr(value: string | undefined, fallback: string): number {
  const parsed = Number(value);
  return value?.trim() && Number.isFinite(parsed) ? parsed : Number(fallback);
}

export function LetterheadSettingsForm({ letterhead }: { letterhead: LetterheadView }) {
  const defaultValues: LetterheadSettingsInput = {
    name: letterhead.name,
    widthMm: letterhead.widthMm,
    alignment: letterhead.alignment,
    marginTopMm: letterhead.marginTopMm,
    gapBottomMm: letterhead.gapBottomMm,
  };

  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<LetterheadSettingsInput>({
    resolver: zodResolver(letterheadSettingsSchema),
    defaultValues,
  });

  const watched = useWatch({ control });
  const idPrefix = `letterhead-${letterhead.id}`;

  async function onSubmit(values: LetterheadSettingsInput) {
    const result = await updateLetterheadAction(letterhead.id, values);

    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      toast.error(result.message);
      return;
    }

    toast.success("Pengaturan kop disimpan.");
    reset(values);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 sm:grid-cols-[1fr_9rem]" noValidate>
      <div className="space-y-4">
        <FormField label="Nama kop" htmlFor={`${idPrefix}-name`} error={errors.name?.message}>
          <Input id={`${idPrefix}-name`} {...register("name")} />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Lebar (mm)"
            htmlFor={`${idPrefix}-width`}
            hint="Lebar gambar di halaman, 20-210"
            error={errors.widthMm?.message}
          >
            <Input id={`${idPrefix}-width`} inputMode="decimal" {...register("widthMm")} />
          </FormField>
          <FormField label="Posisi" htmlFor={`${idPrefix}-alignment`} error={errors.alignment?.message}>
            <NativeSelect id={`${idPrefix}-alignment`} {...register("alignment")}>
              {LETTERHEAD_ALIGNMENTS.map((value) => (
                <option key={value} value={value}>
                  {LETTERHEAD_ALIGNMENT_LABELS[value]}
                </option>
              ))}
            </NativeSelect>
          </FormField>
          <FormField label="Margin atas (mm)" htmlFor={`${idPrefix}-top`} error={errors.marginTopMm?.message}>
            <Input id={`${idPrefix}-top`} inputMode="decimal" {...register("marginTopMm")} />
          </FormField>
          <FormField
            label="Jarak ke judul (mm)"
            htmlFor={`${idPrefix}-gap`}
            error={errors.gapBottomMm?.message}
          >
            <Input id={`${idPrefix}-gap`} inputMode="decimal" {...register("gapBottomMm")} />
          </FormField>
        </div>

        <Button type="submit" disabled={!isDirty || isSubmitting}>
          {isSubmitting ? "Menyimpan..." : "Simpan pengaturan"}
        </Button>
      </div>

      <div className="space-y-1">
        <LetterheadPagePreview
          id={letterhead.id}
          widthPx={letterhead.widthPx}
          heightPx={letterhead.heightPx}
          widthMm={numberOr(watched.widthMm, letterhead.widthMm)}
          alignment={watched.alignment ?? letterhead.alignment}
          marginTopMm={numberOr(watched.marginTopMm, letterhead.marginTopMm)}
          gapBottomMm={numberOr(watched.gapBottomMm, letterhead.gapBottomMm)}
        />
        <p className="text-center text-xs text-muted-foreground">Pratinjau perkiraan, A4</p>
      </div>
    </form>
  );
}