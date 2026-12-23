"use client";

import Link from "next/link";
import { useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { FormField } from "@/components/forms/form-field";
import { NativeSelect } from "@/components/forms/native-select";
import { LetterheadPagePreview } from "@/features/letterheads/components/letterhead-page-preview";
import { LetterheadUploadPanel } from "@/features/letterheads/components/letterhead-upload-panel";
import type { LetterheadView } from "@/features/letterheads/letterhead.types";
import type { BastDraftInput } from "../schemas/bast-draft.schema";

function optionLabel(letterhead: LetterheadView): string {
  const notes = [
    letterhead.isDefault ? "default" : null,
    !letterhead.isActive ? "nonaktif" : null,
    letterhead.scope === "DOCUMENT_ONLY" ? "sekali pakai" : null,
  ].filter(Boolean);

  return notes.length > 0 ? `${letterhead.name} (${notes.join(", ")})` : letterhead.name;
}

export function BastLetterheadField({ letterheads }: { letterheads: LetterheadView[] }) {
  const {
    register,
    control,
    setValue,
    formState: { errors },
  } = useFormContext<BastDraftInput>();
  const [uploaded, setUploaded] = useState<LetterheadView[]>([]);
  const selectedId = useWatch({ control, name: "letterheadId" });

  // Kop library yang baru dijadikan default menggantikan status default pada daftar yang sudah dimuat.
  const newDefaultId = [...uploaded].reverse().find((letterhead) => letterhead.isDefault)?.id;
  const options = [...letterheads, ...uploaded].map((letterhead) =>
    newDefaultId && letterhead.id !== newDefaultId ? { ...letterhead, isDefault: false } : letterhead,
  );
  const selected = options.find((letterhead) => letterhead.id === selectedId);

  function handleUploaded(letterhead: LetterheadView) {
    setUploaded((previous) => [...previous, letterhead]);
    setValue("letterheadId", letterhead.id, { shouldDirty: true, shouldValidate: true });
  }

  return (
    <div className="grid gap-6 sm:grid-cols-[1fr_9rem]">
      <div className="space-y-3">
        <FormField
          label="Kop surat"
          htmlFor="letterheadId"
          hint="Wajib dipilih sebelum dokumen diterbitkan."
          error={errors.letterheadId?.message}
        >
          <NativeSelect id="letterheadId" {...register("letterheadId")}>
            <option value="">Belum dipilih</option>
            {options.map((letterhead) => (
              <option key={letterhead.id} value={letterhead.id}>
                {optionLabel(letterhead)}
              </option>
            ))}
          </NativeSelect>
        </FormField>

        <LetterheadUploadPanel onUploaded={handleUploaded} />

        <p className="text-xs text-muted-foreground">
          Kelola semua kop di{" "}
          <Link href="/settings/letterheads" className="underline">
            Pengaturan
          </Link>
          .
        </p>
      </div>

      {selected ? (
        <div className="space-y-1">
          <LetterheadPagePreview
            id={selected.id}
            widthPx={selected.widthPx}
            heightPx={selected.heightPx}
            widthMm={Number(selected.widthMm)}
            alignment={selected.alignment}
            marginTopMm={Number(selected.marginTopMm)}
            gapBottomMm={Number(selected.gapBottomMm)}
          />
          <p className="text-center text-xs text-muted-foreground">Pratinjau perkiraan, A4</p>
        </div>
      ) : null}
    </div>
  );
}