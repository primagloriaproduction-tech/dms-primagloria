"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applyFieldErrors } from "@/components/forms/apply-field-errors";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { updateCompanyProfileAction } from "../actions/company.actions";
import { companyProfileSchema, type CompanyProfileInput } from "../schemas/company.schema";
import { STATEMENT_FORMAT_HINT } from "@/features/bast/bast.constants";

export function CompanyProfileForm({ defaultValues }: { defaultValues: CompanyProfileInput }) {
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<CompanyProfileInput>({
    resolver: zodResolver(companyProfileSchema),
    defaultValues,
  });

  async function onSubmit(values: CompanyProfileInput) {
    const result = await updateCompanyProfileAction(values);

    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      toast.error(result.message);
      return;
    }

    toast.success("Profil perusahaan disimpan.");
    reset(values);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
      <FormField label="Nama perusahaan" htmlFor="companyName" error={errors.companyName?.message}>
        <Input id="companyName" {...register("companyName")} />
      </FormField>

      <FormField
        label="Nama legal"
        htmlFor="legalName"
        hint="Contoh: PT ... (opsional)"
        error={errors.legalName?.message}
      >
        <Input id="legalName" {...register("legalName")} />
      </FormField>

      <FormField label="Alamat" htmlFor="address" error={errors.address?.message}>
        <Textarea id="address" rows={3} {...register("address")} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Telepon" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" {...register("phone")} />
        </FormField>
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" {...register("email")} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField
          label="Website"
          htmlFor="website"
          hint="Diawali http:// atau https://"
          error={errors.website?.message}
        >
          <Input id="website" {...register("website")} />
        </FormField>
        <FormField label="NPWP" htmlFor="taxNumber" error={errors.taxNumber?.message}>
          <Input id="taxNumber" {...register("taxNumber")} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">        
        <FormField
            label="Syarat dan ketentuan default (PO)"
            htmlFor="defaultPoTerms"
            hint="Menjadi isi awal syarat dan ketentuan pada PO baru. Dapat diubah per dokumen."
            error={errors.defaultPoTerms?.message}
          >
            <Textarea id="defaultPoTerms" rows={4} {...register("defaultPoTerms")} />
        </FormField>
      </div>
      <div className="space-y-4 border-t pt-4">
        <div>
          <h3 className="text-sm font-medium">Isian awal dokumen BAST</h3>
          <p className="text-xs text-muted-foreground">{STATEMENT_FORMAT_HINT}</p>
          <p className="text-xs text-muted-foreground">
            Menjadi isian awal pada BAST baru dan dapat diubah per dokumen. Kosongkan bila belum ada
            redaksi baku.
          </p>
        </div>

        <FormField
          label="Pernyataan serah terima: Barang"
          htmlFor="defaultBastStatementGoods"
          error={errors.defaultBastStatementGoods?.message}
        >
          <Textarea id="defaultBastStatementGoods" rows={3} {...register("defaultBastStatementGoods")} />
        </FormField>
        <FormField
          label="Pernyataan serah terima: Pekerjaan"
          htmlFor="defaultBastStatementWork"
          error={errors.defaultBastStatementWork?.message}
        >
          <Textarea id="defaultBastStatementWork" rows={3} {...register("defaultBastStatementWork")} />
        </FormField>
        <FormField
          label="Pernyataan serah terima: Jasa"
          htmlFor="defaultBastStatementServices"
          error={errors.defaultBastStatementServices?.message}
        >
          <Textarea
            id="defaultBastStatementServices"
            rows={3}
            {...register("defaultBastStatementServices")}
          />
        </FormField>

        <div className="grid gap-4 sm:grid-cols-2">
          <FormField
            label="Nama penandatangan perusahaan"
            htmlFor="defaultSignerName"
            error={errors.defaultSignerName?.message}
          >
            <Input id="defaultSignerName" {...register("defaultSignerName")} />
          </FormField>
          <FormField
            label="Jabatan atau keterangan penandatangan"
            htmlFor="defaultSignerTitle"
            error={errors.defaultSignerTitle?.message}
          >
            <Input id="defaultSignerTitle" {...register("defaultSignerTitle")} />
          </FormField>
        </div>

        <FormField
          label="Catatan default BAST"
          htmlFor="defaultBastNotes"
          error={errors.defaultBastNotes?.message}
        >
          <Textarea id="defaultBastNotes" rows={3} {...register("defaultBastNotes")} />
        </FormField>
      </div>

      <Button type="submit" disabled={!isDirty || isSubmitting}>
        {isSubmitting ? "Menyimpan..." : "Simpan"}
      </Button>
    </form>
  );
}