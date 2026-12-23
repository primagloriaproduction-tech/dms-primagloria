const UNITS = ["KB", "MB", "GB"] as const;

/** 1536 -> "1,5 KB". */
export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;

  let value = bytes / 1024;
  let unit = 0;
  while (value >= 1024 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }

  const text = value.toFixed(1).replace(".", ",").replace(/,0$/, "");
  return `${text} ${UNITS[unit]}`;
}