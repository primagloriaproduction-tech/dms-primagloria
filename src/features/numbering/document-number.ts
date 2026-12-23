import type { ResetPolicyValue } from "./numbering.constants";

export type NumberFormat = { template: string; prefix: string; padding: number };
export type NumberParts = { year: number; month: number; sequence: number };
export type PeriodParts = { year: number; month: number };

const PLACEHOLDER_NAMES = new Set(["PREFIX", "YYYY", "YY", "MM", "SEQ"]);
const ANY_PLACEHOLDER = /\{([^}]*)\}/g;
const ALLOWED_LITERALS = /^[A-Za-z0-9/._-]*$/;

/** Contoh: "{PREFIX}/PG/{YYYY}/{SEQ}" + {PO, 4} + {2026, 11, 1} -> "PO/PG/2026/0001". */
export function formatDocumentNumber(format: NumberFormat, parts: NumberParts): string {
  const values: Record<string, string> = {
    PREFIX: format.prefix,
    YYYY: String(parts.year),
    YY: String(parts.year % 100).padStart(2, "0"),
    MM: String(parts.month).padStart(2, "0"),
    SEQ: String(parts.sequence).padStart(format.padding, "0"), // tidak dipotong jika lebih panjang
  };

  return format.template.replace(ANY_PLACEHOLDER, (match, name: string) => values[name] ?? match);
}

/** Kunci periode untuk DocumentSequence: "2026" | "2026-11" | "ALL". */
export function getPeriodKey(policy: ResetPolicyValue, { year, month }: PeriodParts): string {
  switch (policy) {
    case "YEARLY":
      return String(year);
    case "MONTHLY":
      return `${year}-${String(month).padStart(2, "0")}`;
    case "NEVER":
      return "ALL";
  }
}

/** Mengembalikan pesan error, atau null jika format valid. */
export function validateTemplate(template: string, policy: ResetPolicyValue): string | null {
  const names = [...template.matchAll(ANY_PLACEHOLDER)].map((match) => match[1]);

  const unknown = names.find((name) => !PLACEHOLDER_NAMES.has(name));
  if (unknown !== undefined) return `Placeholder {${unknown}} tidak dikenal.`;

  if (!ALLOWED_LITERALS.test(template.replace(ANY_PLACEHOLDER, ""))) {
    return "Karakter tidak diizinkan. Gunakan huruf, angka, dan / . _ - saja.";
  }

  if (names.filter((name) => name === "SEQ").length !== 1) {
    return "Format harus memuat tepat satu {SEQ}.";
  }

  const hasYear = names.includes("YYYY") || names.includes("YY");
  if (policy === "YEARLY" && !hasYear) {
    return "Reset tahunan memerlukan {YYYY} atau {YY} pada format.";
  }
  if (policy === "MONTHLY" && !(hasYear && names.includes("MM"))) {
    return "Reset bulanan memerlukan tahun ({YYYY} atau {YY}) dan {MM} pada format.";
  }

  return null;
}

/** Untuk pratinjau di form. Null jika input belum valid. */
export function previewDocumentNumber(
  input: NumberFormat & { resetPolicy: ResetPolicyValue },
  sample: PeriodParts,
): string | null {
  if (validateTemplate(input.template, input.resetPolicy) !== null) return null;
  if (!Number.isInteger(input.padding) || input.padding < 1) return null;

  return formatDocumentNumber(input, { ...sample, sequence: 1 });
}

/**
 * documentDate disimpan sebagai @db.Date, yaitu tengah malam UTC.
 * Komponen UTC dibaca agar tahun dan bulan tidak bergeser oleh zona waktu server.
 */
export function partsFromDocumentDate(date: Date): PeriodParts {
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
}