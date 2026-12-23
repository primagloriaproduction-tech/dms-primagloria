import { formatIdr } from "@/lib/format-number";
import type { CalcOutcome } from "../calculation/calculate-po";

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={strong ? "flex justify-between border-t pt-2 font-semibold" : "flex justify-between"}>
      <dt>{label}</dt>
      <dd className="tabular-nums">{value}</dd>
    </div>
  );
}

export function PoTotals({ calculation }: { calculation: CalcOutcome }) {
  if (!calculation.ok) {
    return (
      <p className="text-sm text-muted-foreground">
        Total belum dapat dihitung. {calculation.message}
      </p>
    );
  }

  const { result } = calculation;
  return (
    <div className="ml-auto w-full max-w-sm space-y-2">
      <dl className="space-y-1 text-sm">
        <Row label="Sub total" value={formatIdr(result.subtotal)} />
        <Row label="Diskon" value={formatIdr(result.totalDiscount)} />
        <Row label="Pajak" value={formatIdr(result.totalTax)} />
        <Row label="Total" value={formatIdr(result.grandTotal)} strong />
      </dl>
      <p className="text-xs text-muted-foreground">
        Tampilan perkiraan. Nilai final dihitung ulang oleh server saat disimpan.
      </p>
    </div>
  );
}