"use client";

import { Trash2 } from "lucide-react";
import { useFieldArray, useFormContext, useWatch } from "react-hook-form";
import { toMessageMap } from "@/components/forms/form-errors";
import { FormField } from "@/components/forms/form-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { BAST_MAX_ITEMS } from "../bast.constants";
import { BAST_ITEM_FIELDS, BAST_ITEM_NOUNS, type ItemFieldConfig } from "../bast.item-fields";
import { EMPTY_BAST_ITEM } from "../bast.mapper";
import type { BastDraftInput } from "../schemas/bast-draft.schema";

function ItemInput({ index, config }: { index: number; config: ItemFieldConfig }) {
  const { register } = useFormContext<BastDraftInput>();
  const path = `items.${index}.${config.name}` as const;
  const id = `item-${index}-${config.name}`;

  if (config.input === "textarea") {
    return <Textarea id={id} rows={2} placeholder={config.placeholder} {...register(path)} />;
  }

  return (
    <Input
      id={id}
      type={config.input === "date" ? "date" : "text"}
      inputMode={config.input === "decimal" ? "decimal" : undefined}
      placeholder={config.placeholder}
      {...register(path)}
    />
  );
}

export function BastItemsEditor() {
  const {
    control,
    formState: { errors },
  } = useFormContext<BastDraftInput>();
  const type = useWatch({ control, name: "type" });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const config = BAST_ITEM_FIELDS[type];
  const noun = BAST_ITEM_NOUNS[type];
  const listError = errors.items?.root?.message ?? errors.items?.message;

  return (
    <div className="space-y-4">
      {fields.map((field, index) => {
        const messages = toMessageMap(errors.items?.[index]);

        return (
          <div key={field.id} className="space-y-3 rounded-md border p-4">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">
                {noun} {index + 1}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                aria-label={`Hapus ${noun.toLowerCase()} ${index + 1}`}
                disabled={fields.length === 1}
                onClick={() => remove(index)}
              >
                <Trash2 className="size-4" />
              </Button>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {config.map((itemField) => (
                <div key={itemField.name} className={itemField.wide ? "sm:col-span-2" : undefined}>
                  <FormField
                    label={itemField.label}
                    htmlFor={`item-${index}-${itemField.name}`}
                    error={messages[itemField.name]}
                  >
                    <ItemInput index={index} config={itemField} />
                  </FormField>
                </div>
              ))}
            </div>
          </div>
        );
      })}

      {listError ? <p className="text-sm text-destructive">{listError}</p> : null}

      <div className="flex flex-wrap items-center gap-3">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={fields.length >= BAST_MAX_ITEMS}
          onClick={() => append({ ...EMPTY_BAST_ITEM })}
        >
          Tambah {noun.toLowerCase()}
        </Button>
        {type === "GOODS" ? (
          <p className="text-xs text-muted-foreground">
            Kuantitas tanpa pemisah ribuan, desimal memakai titik. Contoh: 12 atau 2.5
          </p>
        ) : null}
      </div>
    </div>
  );
}