"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadLetterheadAction } from "../actions/letterhead.actions";
import { validateLetterheadFormInput } from "../letterhead.client-validation";

type FieldMessages = Partial<Record<"name" | "file" | "root", string>>;

export function LetterheadUploadForm() {
  const [errors, setErrors] = useState<FieldMessages>({});
  const [isUploading, setIsUploading] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget; // diambil sebelum await
    const formData = new FormData(form);

    formData.set("scope", "LIBRARY");
    formData.set("makeDefault", formData.get("makeDefault") === "on" ? "true" : "false");

    const file = formData.get("file");
    const clientErrors: FieldMessages = validateLetterheadFormInput({
      name: String(formData.get("name") ?? ""),
      scope: "LIBRARY",
      file: file instanceof File ? file : null,
    });

    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setIsUploading(true);
    const result = await uploadLetterheadAction(formData);
    setIsUploading(false);

    if (!result.ok) {
      const fieldErrors = result.fieldErrors ?? {};
      setErrors({
        name: fieldErrors.name?.[0],
        file: fieldErrors.file?.[0],
        root: Object.keys(fieldErrors).length === 0 ? result.message : undefined,
      });
      return;
    }

    form.reset();
    toast.success("Kop surat ditambahkan.");
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-xl space-y-4" noValidate>
      <FormField label="Nama kop" htmlFor="letterhead-name" error={errors.name}>
        <Input id="letterhead-name" name="name" placeholder="Contoh: Kop Utama" />
      </FormField>

      <FormField
        label="File gambar"
        htmlFor="letterhead-file"
        hint="PNG atau JPG, maksimal 5 MB. Gambar yang lebarnya melebihi 2480 px akan diperkecil otomatis."
        error={errors.file}
      >
        <Input id="letterhead-file" name="file" type="file" accept="image/png,image/jpeg" />
      </FormField>

      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="makeDefault" className="size-4 accent-primary" />
        Jadikan kop default
      </label>

      {errors.root && (
        <p role="alert" className="text-sm text-destructive">
          {errors.root}
        </p>
      )}

      <Button type="submit" disabled={isUploading}>
        {isUploading ? "Mengunggah..." : "Unggah kop"}
      </Button>
    </form>
  );
}