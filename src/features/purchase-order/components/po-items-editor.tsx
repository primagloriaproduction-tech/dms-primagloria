"use client";

import { Trash2 } from "lucide-react";
import { useFieldArray, useFormContext } from "react-hook-form";
import { firstMessage } from "@/components/forms/form-errors";
import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { formatIdr } from "@/lib/format-number";
import { cn } from "@/lib/utils";
import type { CalcOutcome } from "../calculation/calculate-po";
import { DISCOUNT_TYPES, DISCOUNT_TYPE_LABELS, PO_MAX_ITEMS } from "../po.constants";
import { EMPTY_PO_ITEM } from "../po.mapper";
import type { PoDraftInput } from "../schemas/po-draft.schema";

const GRID =
  "grid grid-cols-[minmax(220px,3fr)_90px_90px_140px_170px_90px_150px_40px] items-start gap-2";

export function PoItemsEditor({ calculation }: { calculation: CalcOutcome }) {
  const {
    register,
    control,
    formState: { errors },
  } = useFormContext<PoDraftInput>();
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const lineTotals = calculation.ok ? calculation.result.items : null;
  const listError = errors.items?.root?.message ?? errors.items?.message;

  return (
    <div className="space-y-3">
      <div className="overflow-x-auto">
        <div className="min-w-[1000px] space-y-2">
          <div className={cn(GRID, "px-1 text-xs font-medium text-muted-foreground")}>
            <span>Item</span>
            <span>Qty</span>
            <span>Satuan</span>
            <span>Harga satuan</span>
            <span>Diskon</span>
            <span>Pajak (%)</span>
            <span className="text-right">Jumlah</span>
            <span />
          </div>

          {fields.map((field, index) => {
            const rowError = firstMessage(errors.items?.[index]);
            const lineTotal = lineTotals?.[index]?.lineTotal;

            return (
              <div key={field.id} className="space-y-1 rounded-md border p-2">
                <div className={GRID}>
                  <div className="space-y-1">
                    <Input
                      placeholder="Nama barang / jasa"
                      aria-label={`Nama item baris ${index + 1}`}
                      {...register(`items.${index}.name`)}
                    />
                    <Input
                      placeholder="Keterangan (opsional)"
                      aria-label={`Keterangan baris ${index + 1}`}
                      {...register(`items.${index}.description`)}
                    />
                  </div>
                  <Input
                    inputMode="decimal"
                    aria-label={`Kuantitas baris ${index + 1}`}
                    {...register(`items.${index}.quantity`)}
                  />
                  <Input
                    placeholder="unit"
                    aria-label={`Satuan baris ${index + 1}`}
                    {...register(`items.${index}.unit`)}
                  />
                  <Input
                    inputMode="decimal"
                    placeholder="0"
                    aria-label={`Harga satuan baris ${index + 1}`}
                    {...register(`items.${index}.unitPrice`)}
                  />
                  <div className="flex gap-1">
                    <NativeSelect
                      className="w-16 px-2"
                      aria-label={`Jenis diskon baris ${index + 1}`}
                      {...register(`items.${index}.discountType`)}
                    >
                      {DISCOUNT_TYPES.map((type) => (
                        <option key={type} value={type}>
                          {DISCOUNT_TYPE_LABELS[type]}
                        </option>
                      ))}
                    </NativeSelect>
                    <Input
                      inputMode="decimal"
                      aria-label={`Nilai diskon baris ${index + 1}`}
                      {...register(`items.${index}.discountValue`)}
                    />
                  </div>
                  <Input
                    inputMode="decimal"
                    aria-label={`Tarif pajak baris ${index + 1}`}
                    {...register(`items.${index}.taxRate`)}
                  />
                  <p className="pt-2 text-right text-sm tabular-nums">
                    {lineTotal ? formatIdr(lineTotal) : "-"}
                  </p>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={`Hapus baris ${index + 1}`}
                    disabled={fields.length === 1}
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
                {rowError && (
                  <p className="text-sm text-destructive">
                    Baris {index + 1}: {rowError}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {listError && <p className="text-sm text-destructive">{listError}</p>}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fields.length >= PO_MAX_ITEMS}
          onClick={() => append({ ...EMPTY_PO_ITEM })}
        >
          Tambah item
        </Button>
        <p className="text-xs text-muted-foreground">
          Isi angka tanpa pemisah ribuan, desimal memakai titik. Contoh: 1500000 atau 12.5
        </p>
      </div>
    </div>
  );
}