"use client";

import { useState } from "react";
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
import { NUMBERING_METHODS, NUMBERING_METHOD_LABELS } from "@/features/documents/document.constants";
import type { PartyOption } from "@/features/parties/party.types";
import { createBastDraftAction, updateBastDraftAction, issueBastDraftAction } from "../actions/bast.actions";
import {
  BAST_TYPES,
  BAST_TYPE_LABELS,
  STATEMENT_FORMAT_HINT,
  type BastTypeValue,
  type CompanySideValue,
} from "../bast.constants";
import { defaultNewPartyRole, isUntouchedStatement } from "../bast.builders";
import { BAST_ITEM_SECTION_TITLES } from "../bast.item-fields";
import type { BastFormContext } from "../services/bast-form.service";
import { bastDraftSchema, type BastDraftInput } from "../schemas/bast-draft.schema";
import { BastItemsEditor } from "./bast-items-editor";
import { BastLetterheadField } from "./bast-letterhead-field";
import { BastPartyPicker } from "./bast-party-picker";
import { BastReferenceFields } from "./bast-reference-fields";
import { BastServiceDetails } from "./bast-service-details";
import { useSignerPrefill } from "./use-signer-prefill";

type Props = {
  defaultValues: BastDraftInput;
  context: BastFormContext;
  initialParties: { handover: PartyOption | null; receiver: PartyOption | null };
  /** Diisi saat mengubah draft yang sudah ada. */
  existing?: { id: string; version: number; allocatedNumber: string | null };
};


type SavedDraft = { id: string; version: number };
type FailedResult = { message: string; fieldErrors?: Record<string, string[]> };

const ISSUE_CONFIRMATION =
  "Terbitkan dokumen ini? Nomor dokumen akan dialokasikan dan dokumen tidak dapat diubah lagi.";

export function BastForm({ defaultValues, context, initialParties, existing }: Props) {
  const router = useRouter();
  const isEdit = existing !== undefined;
  const [formError, setFormError] = useState<string | null>(null);

  const form = useForm<BastDraftInput>({ resolver: zodResolver(bastDraftSchema), defaultValues });
  const {
    register,
    control,
    handleSubmit,
    setError,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  const type = useWatch({ control, name: "type" });
  const numberingMethod = useWatch({ control, name: "numberingMethod" });
  const handover = useWatch({ control, name: "handover" });
  const receiver = useWatch({ control, name: "receiver" });

  const prefillSigner = useSignerPrefill({
    getValues,
    setValue,
    companySigner: context.companySigner,
  });

  /** Redaksi pernyataan ikut berganti hanya bila belum Anda ubah. */
  /** Redaksi pernyataan ikut berganti hanya bila belum Anda ubah. */
  function handleTypeChange(event: { target: { value: string } }) {
    const nextType = event.target.value as BastTypeValue;

    if (isUntouchedStatement(getValues("statement"), context.statementDefaults)) {
      setValue("statement", context.statementDefaults[nextType], { shouldDirty: true });
    }
  }

  const companySide: CompanySideValue =
    receiver.source === "COMPANY" ? "RECEIVER" : handover.source === "COMPANY" ? "HANDOVER" : "NONE";
  const defaultRole = defaultNewPartyRole(companySide);

  const hasReferenceValues = Object.values(defaultValues.referenceFields).some(Boolean);

  function reportFailure(result: FailedResult) {
    applyFieldErrors(setError, result.fieldErrors);
    setFormError(result.message);
    toast.error(result.message);
  }

  /** Menyimpan draft. Mengembalikan id dan versi terbaru, atau null bila gagal. */
  async function saveDraft(values: BastDraftInput): Promise<SavedDraft | null> {
    setFormError(null);

    if (existing) {
      const result = await updateBastDraftAction(existing.id, existing.version, values);
      if (!result.ok) {
        reportFailure(result);
        return null;
      }
      return { id: existing.id, version: result.data.version };
    }

    const result = await createBastDraftAction(values);
    if (!result.ok) {
      reportFailure(result);
      return null;
    }
    return { id: result.data.id, version: result.data.version };
  }

  async function onSaveDraft(values: BastDraftInput) {
    if (!(await saveDraft(values))) return;

    toast.success(isEdit ? "Draft diperbarui." : "Draft disimpan.");
    router.push("/bast");
  }

  async function onSaveAndIssue(values: BastDraftInput) {
    if (!window.confirm(ISSUE_CONFIRMATION)) return;

    const saved = await saveDraft(values);
    if (!saved) return;

    const issued = await issueBastDraftAction(saved.id, saved.version);
    if (issued.ok) {
      toast.success(`Dokumen terbit dengan nomor ${issued.data.documentNumber}.`);
      router.push(`/bast/${saved.id}`);
      return;
    }

    // Draft sudah tersimpan: jangan sampai penyimpanan berikutnya membuat draft ganda.
    if (isEdit) {
      reportFailure(issued);
      router.refresh();
    } else {
      toast.error(`Draft tersimpan, tetapi penerbitan gagal: ${issued.message}`);
      router.replace(`/bast/${saved.id}/edit`);
    }
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={handleSubmit(onSaveDraft)} className="space-y-6" noValidate>
        <FormSection title="Informasi dokumen">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Jenis BAST" htmlFor="type" error={errors.type?.message}>
              <NativeSelect id="type" {...register("type", { onChange: handleTypeChange })}>
                {BAST_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {BAST_TYPE_LABELS[value]}
                  </option>
                ))}
              </NativeSelect>
            </FormField>

            <FormField label="Tanggal dokumen" htmlFor="documentDate" error={errors.documentDate?.message}>
              <Input id="documentDate" type="date" {...register("documentDate")} />
            </FormField>

            <FormField label="Lokasi" htmlFor="location" error={errors.location?.message}>
              <Input id="location" {...register("location")} />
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

        <FormSection
          title="Pihak"
          description="Pihak yang menyerahkan dan pihak yang menerima. Perusahaan hanya dapat berada di salah satu sisi."
        >
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="space-y-4 rounded-md border p-4">
              <h3 className="text-sm font-semibold">Pihak yang menyerahkan</h3>
              <Controller
                control={control}
                name="handover"
                render={({ field }) => (
                  <BastPartyPicker
                    idPrefix="handover"
                    value={field.value}
                    initialParty={initialParties.handover}
                    companyName={context.companyName}
                    companyDisabled={receiver.source === "COMPANY"}
                    defaultRole={defaultRole}
                    errors={errors.handover}
                    onChange={(next, contact) => {
                      field.onChange(next);
                      prefillSigner("handover", next, contact);
                    }}
                  />
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Nama penandatangan"
                  htmlFor="handoverSignerName"
                  error={errors.handoverSignerName?.message}
                >
                  <Input id="handoverSignerName" {...register("handoverSignerName")} />
                </FormField>
                <FormField
                  label="Jabatan atau keterangan"
                  htmlFor="handoverSignerTitle"
                  error={errors.handoverSignerTitle?.message}
                >
                  <Input id="handoverSignerTitle" {...register("handoverSignerTitle")} />
                </FormField>
              </div>
            </div>

            <div className="space-y-4 rounded-md border p-4">
              <h3 className="text-sm font-semibold">Pihak yang menerima</h3>
              <Controller
                control={control}
                name="receiver"
                render={({ field }) => (
                  <BastPartyPicker
                    idPrefix="receiver"
                    value={field.value}
                    initialParty={initialParties.receiver}
                    companyName={context.companyName}
                    companyDisabled={handover.source === "COMPANY"}
                    defaultRole={defaultRole}
                    errors={errors.receiver}
                    onChange={(next, contact) => {
                      field.onChange(next);
                      prefillSigner("receiver", next, contact);
                    }}
                  />
                )}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  label="Nama penandatangan"
                  htmlFor="receiverSignerName"
                  error={errors.receiverSignerName?.message}
                >
                  <Input id="receiverSignerName" {...register("receiverSignerName")} />
                </FormField>
                <FormField
                  label="Jabatan"
                  htmlFor="receiverSignerTitle"
                  error={errors.receiverSignerTitle?.message}
                >
                  <Input id="receiverSignerTitle" {...register("receiverSignerTitle")} />
                </FormField>
              </div>
            </div>
          </div>
        </FormSection>

        <FormSection title={BAST_ITEM_SECTION_TITLES[type]}>
          <BastItemsEditor />
        </FormSection>

        {type === "SERVICES" ? (
          <FormSection title="Detail layanan" description="Periode dan kontrak berlaku untuk seluruh dokumen.">
            <BastServiceDetails />
          </FormSection>
        ) : null}

        <FormSection title="Pernyataan dan catatan">
          <FormField
            label="Pernyataan serah terima"
            htmlFor="statement"
            hint={`Terisi dari redaksi awal di Profil Perusahaan, dan dapat diubah per dokumen. ${STATEMENT_FORMAT_HINT}`}
            error={errors.statement?.message}
          >
            <Textarea id="statement" rows={4} {...register("statement")} />
          </FormField>
          <FormField label="Catatan (opsional)" htmlFor="notes" error={errors.notes?.message}>
            <Textarea id="notes" rows={3} {...register("notes")} />
          </FormField>
        </FormSection>

        <BastReferenceFields defaultOpen={hasReferenceValues} />

        <FormSection title="Kop surat">
          <BastLetterheadField letterheads={context.letterheads} />
        </FormSection>

        {formError ? (
          <div
            role="alert"
            className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-destructive/40 bg-destructive/5 p-3 text-sm text-destructive"
          >
            <span>{formError}</span>
            {isEdit ? (
              <Button type="button" variant="outline" size="sm" onClick={() => window.location.reload()}>
                Muat ulang halaman
              </Button>
            ) : null}
          </div>
        ) : null}

        <div className="flex gap-2">
          <Button type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Menyimpan..." : "Simpan draft"}
          </Button>
          <Button
            type="button"
            variant="secondary"
            disabled={isSubmitting}
            onClick={handleSubmit(onSaveAndIssue)}
          >
            Simpan & terbitkan
          </Button>
          <Button type="button" variant="outline" onClick={() => router.push("/bast")}>
            Batal
          </Button>
        </div>
      </form>
    </FormProvider>
  );
}