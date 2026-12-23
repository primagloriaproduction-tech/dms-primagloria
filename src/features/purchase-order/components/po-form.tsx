"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Controller, FormProvider, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applyFieldErrors } from "@/components/forms/apply-field-errors";
import { FormField } from "@/components/forms/form-field";
import { FormSection } from "@/components/forms/form-section";
import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { VendorOption } from "@/features/parties/party.types";
import {
  createPoDraftAction,
  issuePoAction,
  updatePoDraftAction,
} from "../actions/po.actions";
import { tryCalculatePo } from "../calculation/calculate-po";
import { toCalcItems } from "../calculation/to-calc-items";
import {
  NUMBERING_METHODS,
  NUMBERING_METHOD_LABELS,
  PO_TYPES,
  PO_TYPE_LABELS,
} from "../po.constants";
import { poDraftSchema, type PoDraftInput } from "../schemas/po-draft.schema";
import { PoItemsEditor } from "./po-items-editor";
import { PoTotals } from "./po-totals";
import { VendorPicker } from "./vendor-picker";

type Props = {
  defaultValues: PoDraftInput;
  initialVendor: VendorOption | null;
  /** Diisi saat mengubah draft yang sudah ada. */
  existing?: { id: string; version: number; allocatedNumber: string | null };
};

type SavedDraft = { id: string; version: number };
type FailedResult = { message: string; fieldErrors?: Record<string, string[]> };

const ISSUE_CONFIRMATION =
  "Terbitkan dokumen ini? Nomor dokumen akan dialokasikan dan dokumen tidak dapat diubah lagi.";

export function PoForm({ defaultValues, initialVendor, existing }: Props) {
  const router = useRouter();
  const isEdit = existing !== undefined;
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<PoDraftInput>({ resolver: zodResolver(poDraftSchema), defaultValues });
  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = form;

  const type = useWatch({ control, name: "type" });
  const numberingMethod = useWatch({ control, name: "numberingMethod" });
  const watchedItems = useWatch({ control, name: "items" });
  const calculation = useMemo(() => tryCalculatePo(toCalcItems(watchedItems)), [watchedItems]);

  function reportFailure(result: FailedResult) {
    applyFieldErrors(setError, result.fieldErrors);
    setFormError(result.message);
    toast.error(result.message);
  }

  /** Menyimpan draft. Mengembalikan id dan versi terbaru, atau null bila gagal. */
  async function saveDraft(values: PoDraftInput): Promise<SavedDraft | null> {
    setFormError(null);

    if (existing) {
      const result = await updatePoDraftAction(existing.id, existing.version, values);
      if (!result.ok) {
        reportFailure(result);
        return null;
      }
      return { id: existing.id, version: result.data.version };
    }

    const result = await createPoDraftAction(values);
    if (!result.ok) {
      reportFailure(result);
      return null;
    }
    return { id: result.data.id, version: result.data.version };
  }

  async function onSaveDraft(values: PoDraftInput) {
    const saved = await saveDraft(values);
    if (!saved) return;

    toast.success(isEdit ? "Draft diperbarui." : "Draft disimpan.");
    router.push("/purchase-orders");
  }

  async function onSaveAndIssue(values: PoDraftInput) {
    if (!window.confirm(ISSUE_CONFIRMATION)) return;

    const saved = await saveDraft(values);
    if (!saved) return;

    const issued = await issuePoAction(saved.id, saved.version);
    if (!issued.ok) {
      // Draft sudah tersimpan. Pindah ke halaman ubah agar penyimpanan berikutnya tidak membuat draft ganda.
      toast.error(`Draft tersimpan, tetapi penerbitan gagal: ${issued.message}`);
      if (isEdit) router.refresh();
      else router.replace(`/purchase-orders/${saved.id}/edit`);
      return;
    }

    toast.success(`Dokumen terbit dengan nomor ${issued.data.documentNumber}.`);
    router.push(`/purchase-orders/${saved.id}`);
  }

  const deliveryLabel = type === "SERVICES" ? "Tanggal pelaksanaan" : "Tanggal pengiriman";

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSaveDraft)} className="space-y-6" noValidate>
        <FormSection title="Informasi dokumen">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Jenis PO" htmlFor="type" error={errors.type?.message}>
              <NativeSelect id="type" {...register("type")}>
                {PO_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {PO_TYPE_LABELS[value]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <FormField label="Tanggal PO" htmlFor="documentDate" error={errors.documentDate?.message}>
              <Input id="documentDate" type="date" {...register("documentDate")} />
            </FormField>

            <FormField label="Referensi" htmlFor="reference" error={errors.reference?.message}>
              <Input id="reference" {...register("reference")} />
            </FormField>

            <FormField label={deliveryLabel} htmlFor="deliveryDate" error={errors.deliveryDate?.message}>
              <Input id="deliveryDate" type="date" {...register("deliveryDate")} />
            </FormField>

            <FormField
              label="Penomoran"
              htmlFor="numberingMethod"
              error={errors.numberingMethod?.message}
            >
              <NativeSelect id="numberingMethod" {...register("numberingMethod")}>
                {NUMBERING_METHODS.map((value) => (
                  <option
                    key={value}
                    value={value}
                    disabled={value === "MANUAL" && Boolean(existing?.allocatedNumber)}
                  >
                    {NUMBERING_METHOD_LABELS[value]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            {numberingMethod === "MANUAL" ? (
              <FormField
                label="Nomor dokumen"
                htmlFor="documentNumber"
                error={errors.documentNumber?.message}
              >
                <Input id="documentNumber" {...register("documentNumber")} />
              </FormField>
            ) : (
              <div className="space-y-2">
                <p className="text-sm font-medium">Nomor dokumen</p>
                <p className="rounded-md bg-muted px-3 py-2 text-sm text-muted-foreground">
                  {existing?.allocatedNumber
                    ? `${existing.allocatedNumber} (sudah dialokasikan)`
                    : "Dialokasikan otomatis saat dokumen diterbitkan."}
                </p>
              </div>
            )}
          </div>
        </FormSection>

        <FormSection title="Vendor" description="Pihak yang menerima order.">
          <Controller
            control={control}
            name="party"
            render={({ field }) => (
              <VendorPicker
                value={field.value}
                onChange={field.onChange}
                initialVendor={initialVendor}
                errors={errors.party}
              />
            )}
          />
        </FormSection>

        <FormSection title="Item">
          <PoItemsEditor calculation={calculation} />
          <PoTotals calculation={calculation} />
        </FormSection>

        <FormSection title="Catatan">
          <FormField
            label="Instruksi khusus (opsional)"
            htmlFor="notes"
            error={errors.notes?.message}
          >
            <Textarea id="notes" rows={3} {...register("notes")} />
          </FormField>
          <FormField label="Syarat dan ketentuan" htmlFor="terms" error={errors.terms?.message}>
            <Textarea id="terms" rows={4} {...register("terms")} />
          </FormField>
        </FormSection>

        {formError && (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <span>{formError}</span>
            {isEdit && (
              <Button type="button" variant="outline" size="sm" onClick={() => window.location.reload()}>
                Muat ulang halaman
              </Button>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Memproses..." : "Simpan draft"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={handleSubmit(onSaveAndIssue)}
          >
            Simpan & terbitkan
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/purchase-orders")}>
            Batal
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}