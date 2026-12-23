"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { applyFieldErrors } from "@/components/forms/apply-field-errors";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  createPartyAction,
  findSimilarPartiesAction,
  updatePartyAction,
} from "../actions/party.actions";
import { PARTY_ROLES, PARTY_ROLE_LABELS } from "../party.constants";
import type { SimilarParty } from "../party.types";
import { partySchema, type PartyInput } from "../schemas/party.schema";

type Props = {
  defaultValues: PartyInput;
  /** Jika diisi, form berada dalam mode ubah. */
  partyId?: string;
};

export function PartyForm({ defaultValues, partyId }: Props) {
  const router = useRouter();
  const isEdit = partyId !== undefined;

  const [similar, setSimilar] = useState<SimilarParty[]>([]);
  const [pendingValues, setPendingValues] = useState<PartyInput | null>(null);
  const [isConfirming, setIsConfirming] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<PartyInput>({ resolver: zodResolver(partySchema), defaultValues });

  const isBusy = isSubmitting || isConfirming;

  async function save(values: PartyInput) {
    const result = isEdit
      ? await updatePartyAction(partyId, values)
      : await createPartyAction(values);

    if (!result.ok) {
      applyFieldErrors(setError, result.fieldErrors);
      toast.error(result.message);
      return;
    }

    toast.success(isEdit ? "Data diperbarui." : "Data ditambahkan.");
    router.push("/parties");
  }

  async function onSubmit(values: PartyInput) {
    if (!isEdit) {
      const check = await findSimilarPartiesAction(values.name);
      if (check.ok && check.data.length > 0) {
        setSimilar(check.data);
        setPendingValues(values);
        return; // tunggu keputusan admin
      }
    }
    await save(values);
  }

  async function confirmSave() {
    if (!pendingValues) return;
    setIsConfirming(true);
    await save(pendingValues);
    setIsConfirming(false);
  }

  function dismissWarning() {
    setSimilar([]);
    setPendingValues(null);
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="max-w-2xl space-y-4" noValidate>
      <FormField label="Nama" htmlFor="name" error={errors.name?.message}>
        <Input id="name" {...register("name")} />
      </FormField>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Role</legend>
        <div className="flex gap-6">
          {PARTY_ROLES.map((role) => (
            <label key={role} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                value={role}
                className="size-4 accent-primary"
                {...register("roles")}
              />
              {PARTY_ROLE_LABELS[role]}
            </label>
          ))}
        </div>
        {errors.roles?.message && (
          <p className="text-sm text-destructive">{errors.roles.message}</p>
        )}
      </fieldset>

      <FormField label="Alamat" htmlFor="address" error={errors.address?.message}>
        <Textarea id="address" rows={3} {...register("address")} />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Nama kontak" htmlFor="contactName" error={errors.contactName?.message}>
          <Input id="contactName" {...register("contactName")} />
        </FormField>
        <FormField label="Telepon" htmlFor="phone" error={errors.phone?.message}>
          <Input id="phone" {...register("phone")} />
        </FormField>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Email" htmlFor="email" error={errors.email?.message}>
          <Input id="email" type="email" {...register("email")} />
        </FormField>
        <FormField label="NPWP" htmlFor="taxNumber" error={errors.taxNumber?.message}>
          <Input id="taxNumber" {...register("taxNumber")} />
        </FormField>
      </div>

      <FormField label="Catatan" htmlFor="notes" error={errors.notes?.message}>
        <Textarea id="notes" rows={3} {...register("notes")} />
      </FormField>

      {similar.length > 0 && (
        <div
          role="alert"
          className="space-y-3 rounded-md border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <p className="font-medium">Nama serupa sudah ada:</p>
          <ul className="list-inside list-disc">
            {similar.map((party) => (
              <li key={party.id}>{party.name}</li>
            ))}
          </ul>
          <div className="flex gap-2">
            <Button type="button" onClick={confirmSave} disabled={isBusy}>
              Tetap simpan
            </Button>
            <Button type="button" variant="outline" onClick={dismissWarning} disabled={isBusy}>
              Periksa lagi
            </Button>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <Button type="submit" disabled={isBusy}>
          {isBusy ? "Menyimpan..." : "Simpan"}
        </Button>
        <Button type="button" variant="outline" onClick={() => router.push("/parties")}>
          Batal
        </Button>
      </div>
    </form>
  );
}