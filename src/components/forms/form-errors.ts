/** Meratakan objek error satu tingkat: { name: { message } } -> { name: "..." }. */
export function toMessageMap(errors: unknown): Record<string, string> {
  if (typeof errors !== "object" || errors === null) return {};

  const map: Record<string, string> = {};
  for (const [key, value] of Object.entries(errors)) {
    if (key === "message" && typeof value === "string") {
      map.root = value; // error di level objek itu sendiri, mis. dari server
      continue;
    }
    const message = (value as { message?: unknown } | null)?.message;
    if (typeof message === "string") map[key] = message;
  }
  return map;
}

export function firstMessage(errors: unknown): string | undefined {
  return Object.values(toMessageMap(errors))[0];
}