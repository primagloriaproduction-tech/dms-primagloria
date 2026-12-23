"use client";

import { useId, useState, type KeyboardEvent } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { uploadLetterheadAction } from "../actions/letterhead.actions";
import {
  buildLetterheadFormData,
  validateLetterheadFormInput,
} from "../letterhead.client-validation";
import type { LetterheadScopeValue } from "../letterhead.constants";
import type { LetterheadView } from "../letterhead.types";

type FieldMessages = Partial<Record<"name" | "file" | "root", string>>;

type Props = {
  /** Dipanggil setelah unggahan berhasil, dengan kop yang baru dibuat. */
  onUploaded: (letterhead: LetterheadView) => void;
};

/** Sengaja bukan <form>: panel ini berada di dalam form lain (form BAST). */
export function LetterheadUploadPanel({ onUploaded }: Props) {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [scope, setScope] = useState<LetterheadScopeValue>("DOCUMENT_ONLY");
  const [name, setName] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [fileInputKey, setFileInputKey] = useState(0); // mengganti key mengosongkan input file
  const [makeDefault, setMakeDefault] = useState(false);
  const [errors, setErrors] = useState<FieldMessages>({});
  const [isUploading, setIsUploading] = useState(false);

  function close() {
    setIsOpen(false);
    setScope("DOCUMENT_ONLY");
    setName("");
    setFile(null);
    setFileInputKey((key) => key + 1);
    setMakeDefault(false);
    setErrors({});
  }

  // Enter pada isian tidak boleh mengirim form BAST di sekitarnya; tombol tetap bisa diaktifkan Enter.
  function preventSubmitOnEnter(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) {
      event.preventDefault();
    }
  }

  async function handleUpload() {
    const clientErrors = validateLetterheadFormInput({ name, scope, file });
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }

    setErrors({});
    setIsUploading(true);
    const result = await uploadLetterheadAction(
      buildLetterheadFormData({ name, scope, file, makeDefault }),
    );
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

    toast.success(
      scope === "LIBRARY" ? "Kop disimpan ke library dan dipilih." : "Kop dipilih untuk dokumen ini.",
    );
    onUploaded(result.data);
    close();
  }

  if (!isOpen) {
    return (
      <Button type="button" variant="outline" size="sm" onClick={() => setIsOpen(true)}>
        Unggah kop baru
      </Button>
    );
  }

  return (
    <div className="space-y-4 rounded-md border p-4" onKeyDown={preventSubmitOnEnter}>
      <p className="text-sm font-medium">Unggah kop baru</p>

      <fieldset className="space-y-2">
        <legend className="sr-only">Penyimpanan kop</legend>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name={`${id}-scope`}
            className="mt-1 size-4 accent-primary"
            checked={scope === "DOCUMENT_ONLY"}
            onChange={() => setScope("DOCUMENT_ONLY")}
          />
          <span>
            <span className="font-medium">Hanya untuk dokumen ini</span>
            <span className="block text-xs text-muted-foreground">Tidak muncul di library kop.</span>
          </span>
        </label>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="radio"
            name={`${id}-scope`}
            className="mt-1 size-4 accent-primary"
            checked={scope === "LIBRARY"}
            onChange={() => setScope("LIBRARY")}
          />
          <span>
            <span className="font-medium">Simpan ke library</span>
            <span className="block text-xs text-muted-foreground">
              Dapat dipakai lagi untuk dokumen lain.
            </span>
          </span>
        </label>
      </fieldset>

      <FormField
        label={scope === "LIBRARY" ? "Nama kop" : "Nama kop (opsional)"}
        htmlFor={`${id}-name`}
        error={errors.name}
      >
        <Input
          id={`${id}-name`}
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="Contoh: Kop Utama"
        />
      </FormField>

      <FormField
        label="File gambar"
        htmlFor={`${id}-file`}
        hint="PNG atau JPG, maksimal 5 MB."
        error={errors.file}
      >
        <Input
          key={fileInputKey}
          id={`${id}-file`}
          type="file"
          accept="image/png,image/jpeg"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
        />
      </FormField>

      {scope === "LIBRARY" ? (
        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-primary"
            checked={makeDefault}
            onChange={(event) => setMakeDefault(event.target.checked)}
          />
          Jadikan kop default
        </label>
      ) : null}

      {errors.root ? (
        <p role="alert" className="text-sm text-destructive">
          {errors.root}
        </p>
      ) : null}

      <div className="flex gap-2">
        <Button type="button" size="sm" disabled={isUploading} onClick={handleUpload}>
          {isUploading ? "Mengunggah..." : "Unggah"}
        </Button>
        <Button type="button" variant="outline" size="sm" disabled={isUploading} onClick={close}>
          Batal
        </Button>
      </div>
    </div>
  );
}