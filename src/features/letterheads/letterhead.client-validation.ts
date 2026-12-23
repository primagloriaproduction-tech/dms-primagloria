import { LETTERHEAD_MAX_BYTES, type LetterheadScopeValue } from "./letterhead.constants";

export type LetterheadFormInput = {
  name: string;
  scope: LetterheadScopeValue;
  file: File | null;
};

type FieldErrors = Partial<Record<"name" | "file", string>>;

/** Pengecekan di browser hanya untuk kenyamanan; validasi sebenarnya ada di server. */
export function validateLetterheadFormInput({ name, scope, file }: LetterheadFormInput): FieldErrors {
  const errors: FieldErrors = {};

  if (scope === "LIBRARY" && name.trim() === "") {
    errors.name = "Nama kop wajib diisi untuk kop library.";
  }

  if (!file || file.size === 0) errors.file = "Pilih file kop terlebih dahulu.";
  else if (file.size > LETTERHEAD_MAX_BYTES) errors.file = "Ukuran file melebihi 5 MB.";

  return errors;
}

/** Kop sekali pakai tidak pernah menjadi default, apa pun nilai `makeDefault`. */
export function buildLetterheadFormData(
  input: LetterheadFormInput & { makeDefault: boolean },
): FormData {
  const formData = new FormData();

  if (input.file) formData.set("file", input.file);
  formData.set("name", input.name.trim());
  formData.set("scope", input.scope);
  formData.set("makeDefault", String(input.makeDefault && input.scope === "LIBRARY"));

  return formData;
}