"use client";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applyFieldErrors } from "@/components/forms/apply-field-errors";
import { FormField } from "@/components/forms/form-field";
import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { updateNumberingConfigAction } from "../actions/numbering.actions";
import { previewDocumentNumber, type PeriodParts } from "../document-number";
import {
  PADDING_MAX,
  PADDING_MIN,
  RESET_POLICIES,
  RESET_POLICY_LABELS,
  TEMPLATE_PLACEHOLDERS,
  type DocumentTypeValue,
} from "../numbering.constants";
import { numberingConfigSchema, type NumberingConfigInput } from "../schemas/numbering.schema";

type Props = {
  documentType: DocumentTypeValue;
  defaultValues: NumberingConfigInput;
  /** Tahun dan bulan acuan pratinjau, dihitung di server (zona waktu Asia/Jakarta). */
  sample: PeriodParts;
};

const PADDING_OPTIONS = Array.from(
  { length: PADDING_MAX - PADDING_MIN + 1 },
  (_, index) => PADDING_MIN + index,
);

export function NumberingConfigForm({ documentType, defaultValues, sample }: Props) {
  const {
    register,
    control,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<NumberingConfigInput>({
    resolver: zodResolver(numberingConfigSchema),
    defaultValues,
  });

  const watched = useWatch({ control });
  const preview = previewDocumentNumber(
    {
      template: watched.formatTemplate ?? "",
      prefix: watched.prefix ?? "",
      padding: watched.padding ?? 0,
      resetPolicy: watched.resetPolicy ?? "NEVER",
    },
    sample,
  );

  async function onSubmit(values: NumberingConfigInput) {
    const result = await updateNumberingConfigAction(documentType, values);

    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      toast.error(result.message);
      return;
    }

    toast.success("Konfigurasi penomoran disimpan.");
    reset(values);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="Prefix" htmlFor={`${documentType}-prefix`} error={errors.prefix?.message}>
        <Input id={`${documentType}-prefix`} {...register("prefix")} />
      </FormField>

      <FormField
        label="Format nomor"
        htmlFor={`${documentType}-template`}
        hint={`Placeholder: ${TEMPLATE_PLACEHOLDERS.join("  ")}`}
        error={errors.formatTemplate?.message}
      >
        <Input
          id={`${documentType}-template`}
          className="font-mono"
          {...register("formatTemplate")}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Panjang urutan (padding)"
          htmlFor={`${documentType}-padding`}
          error={errors.padding?.message}
        >
          <NativeSelect
            id={`${documentType}-padding`}
            {...register("padding", { valueAsNumber: true })}
          >
            {PADDING_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value} digit
              </option>
            ))}
          </NativeSelect>
        </FormField>

        <FormField
          label="Kebijakan reset urutan"
          htmlFor={`${documentType}-reset`}
          error={errors.resetPolicy?.message}
        >
          <NativeSelect id={`${documentType}-reset`} {...register("resetPolicy")}>
            {RESET_POLICIES.map((policy) => (
              <option key={policy} value={policy}>
                {RESET_POLICY_LABELS[policy]}
              </option>
            ))}
          </NativeSelect>
        </FormField>
      </div>

      <p className="rounded-md bg-muted px-3 py-2 text-sm">
        Contoh nomor pertama:{" "}
        <span className="font-mono font-medium">{preview ?? "format belum valid"}</span>
      </p>

      <Button type="submit" disabled={!isDirty || isSubmitting}>
        {isSubmitting ? "Menyimpan..." : "Simpan"}
      </Button>
    </form>
  );
}