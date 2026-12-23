export function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function collapseWhitespace(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}