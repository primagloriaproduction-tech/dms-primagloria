"use client";

import { useFormContext } from "react-hook-form";
import { toMessageMap } from "@/components/forms/form-errors";
import { FormField } from "@/components/forms/form-field";
import { Input } from "@/components/ui/input";
import { BAST_REFERENCE_FIELDS } from "../bast.constants";
import type { BastDraftInput } from "../schemas/bast-draft.schema";

export function BastReferenceFields({ defaultOpen }: { defaultOpen: boolean }) {
  const {
    register,
    formState: { errors },
  } = useFormContext<BastDraftInput>();
  const messages = toMessageMap(errors.referenceFields);

  return (
    <details open={defaultOpen} className="rounded-lg border bg-background p-5">
      <summary className="cursor-pointer font-medium">Informasi referensi tambahan (opsional)</summary>
      <p className="mt-1 text-sm text-muted-foreground">
        Tampil di PDF hanya untuk field yang diisi.
      </p>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        {BAST_REFERENCE_FIELDS.map(({ key, label }) => (
          <FormField key={key} label={label} htmlFor={`ref-${key}`} error={messages[key]}>
            <Input
              id={`ref-${key}`}
              type={key === "billingStartDate" ? "date" : "text"}
              {...register(`referenceFields.${key}`)}
            />
          </FormField>
        ))}
      </div>
    </details>
  );
}