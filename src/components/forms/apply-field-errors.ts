import type { FieldValues, Path, UseFormSetError } from "react-hook-form";

export function applyFieldErrors<T extends FieldValues>(
  setError: UseFormSetError<T>,
  fieldErrors?: Record<string, string[]>,
) {
  for (const [name, messages] of Object.entries(fieldErrors ?? {})) {
    if (messages[0]) setError(name as Path<T>, { message: messages[0] });
  }
}