const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export function formatDateOnly(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** "2026-11-26" -> Date tengah malam UTC (sesuai kolom @db.Date). Null jika tidak valid. */
export function parseDateOnly(value: string): Date | null {
  if (!DATE_ONLY_PATTERN.test(value)) return null;

  const date = new Date(`${value}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return null;

  return formatDateOnly(date) === value ? date : null; // menolak mis. 2026-02-30
}