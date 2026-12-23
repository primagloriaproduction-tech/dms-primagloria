type Primitive = string | number | boolean | null;

export type FieldChange = { from: Primitive; to: Primitive };

/** Mengembalikan hanya field yang nilainya berubah, untuk metadata audit. */
export function diffFields<K extends string>(
  before: Record<K, Primitive>,
  after: Record<K, Primitive>,
  keys: readonly K[],
): Record<string, FieldChange> {
  const changes: Record<string, FieldChange> = {};

  for (const key of keys) {
    if (before[key] !== after[key]) {
      changes[key] = { from: before[key], to: after[key] };
    }
  }
  return changes;
}