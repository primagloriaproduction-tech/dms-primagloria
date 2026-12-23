"use client";

import { useFormContext } from "react-hook-form";
import { toMessageMap } from "@/components/forms/form-errors";
import { FormField } from "@/components/forms/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { BastDraftInput } from "../schemas/bast-draft.schema";

/** Detail tingkat dokumen untuk BAST jasa (keputusan D-7). */
export function BastServiceDetails() {
  const {
    register,
    formState: { errors },
  } = useFormContext<BastDraftInput>();
  const messages = toMessageMap(errors.serviceDetails);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Tanggal mulai layanan" htmlFor="service-start" error={messages.periodStart}>
          <Input id="service-start" type="date" {...register("serviceDetails.periodStart")} />
        </FormField>
        <FormField label="Tanggal selesai layanan" htmlFor="service-end" error={messages.periodEnd}>
          <Input id="service-end" type="date" {...register("serviceDetails.periodEnd")} />
        </FormField>
      </div>
      <FormField label="Informasi kontrak" htmlFor="service-contract" error={messages.contractInfo}>
        <Input id="service-contract" {...register("serviceDetails.contractInfo")} />
      </FormField>
      <FormField label="Informasi tambahan" htmlFor="service-additional" error={messages.additionalInfo}>
        <Textarea id="service-additional" rows={2} {...register("serviceDetails.additionalInfo")} />
      </FormField>
    </div>
  );
}