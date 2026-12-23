import { ValidationError } from "@/server/errors";
import type { NumberingMethodValue } from "./document.constants";

type NumberState = { numberingMethod: NumberingMethodValue; documentNumber: string | null };

/**
 * Menentukan nomor yang melekat pada draft. Nomor otomatis baru dialokasikan saat penerbitan,
 * bukan di sini. Draft yang sudah memegang nomor otomatis tidak boleh dialihkan ke manual.
 *
 * @param current keadaan draft saat ini, atau null untuk draft baru
 */
export function resolveDraftDocumentNumber(
  current: NumberState | null,
  input: { numberingMethod: NumberingMethodValue; documentNumber: string },
): string | null {
  if (input.numberingMethod === "MANUAL") {
    if (current?.numberingMethod === "AUTO" && current.documentNumber !== null) {
      throw new ValidationError(
        "Draft ini sudah memegang nomor otomatis, metode penomoran tidak dapat diubah.",
        { numberingMethod: ["Metode penomoran tidak dapat diubah."] },
      );
    }
    return input.documentNumber;
  }

  return current?.numberingMethod === "AUTO" ? current.documentNumber : null;
}