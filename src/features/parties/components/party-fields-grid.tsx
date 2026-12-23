"use client";

import { FormField } from "@/components/forms/form-field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type PartyFields = {
  name: string;
  address: string;
  phone: string;
  email: string;
  taxNumber: string;
  contactName: string;
};

type Props<T extends PartyFields> = {
  value: T;
  onChange: (value: T) => void;
  /** Pesan error per nama field. */
  messages: Record<string, string>;
  /** Awalan id agar beberapa blok pada satu halaman tidak bentrok. */
  idPrefix: string;
  nameLabel: string;
};

/** Isian identitas pihak yang diketik langsung (bukan dari master data). */
export function PartyFieldsGrid<T extends PartyFields>({
  value,
  onChange,
  messages,
  idPrefix,
  nameLabel,
}: Props<T>) {
  const set = (key: keyof PartyFields, next: string) => onChange({ ...value, [key]: next });

  return (
    <div className="space-y-4">
      <FormField label={nameLabel} htmlFor={`${idPrefix}-name`} error={messages.name}>
        <Input
          id={`${idPrefix}-name`}
          value={value.name}
          onChange={(event) => set("name", event.target.value)}
        />
      </FormField>

      <FormField label="Alamat" htmlFor={`${idPrefix}-address`} error={messages.address}>
        <Textarea
          id={`${idPrefix}-address`}
          rows={2}
          value={value.address}
          onChange={(event) => set("address", event.target.value)}
        />
      </FormField>

      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Nama kontak" htmlFor={`${idPrefix}-contact`} error={messages.contactName}>
          <Input
            id={`${idPrefix}-contact`}
            value={value.contactName}
            onChange={(event) => set("contactName", event.target.value)}
          />
        </FormField>
        <FormField label="Telepon" htmlFor={`${idPrefix}-phone`} error={messages.phone}>
          <Input
            id={`${idPrefix}-phone`}
            value={value.phone}
            onChange={(event) => set("phone", event.target.value)}
          />
        </FormField>
        <FormField label="Email" htmlFor={`${idPrefix}-email`} error={messages.email}>
          <Input
            id={`${idPrefix}-email`}
            type="email"
            value={value.email}
            onChange={(event) => set("email", event.target.value)}
          />
        </FormField>
        <FormField label="NPWP" htmlFor={`${idPrefix}-tax`} error={messages.taxNumber}>
          <Input
            id={`${idPrefix}-tax`}
            value={value.taxNumber}
            onChange={(event) => set("taxNumber", event.target.value)}
          />
        </FormField>
      </div>
    </div>
  );
}