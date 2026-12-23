"use client";

import { toMessageMap } from "@/components/forms/form-errors";
import { Button } from "@/components/ui/button";
import { searchVendorsAction } from "@/features/parties/actions/party.actions";
import { PartyFieldsGrid } from "@/features/parties/components/party-fields-grid";
import { PartySearchSelect } from "@/features/parties/components/party-search-select";
import type { VendorOption } from "@/features/parties/party.types";
import type { PoPartyInput } from "../schemas/po-draft.schema";

type NewParty = Extract<PoPartyInput, { source: "NEW" }>;

const EMPTY_MASTER_PARTY: PoPartyInput = { source: "MASTER", partyId: "" };
const EMPTY_NEW_PARTY: NewParty = {
  source: "NEW",
  name: "",
  address: "",
  phone: "",
  email: "",
  taxNumber: "",
  contactName: "",
  saveToMaster: true, // vendor yang diketik biasanya dipakai lagi
};

type Props = {
  value: PoPartyInput;
  onChange: (value: PoPartyInput) => void;
  /** Vendor yang sudah terpilih saat draft dibuka untuk diubah. */
  initialVendor: VendorOption | null;
  /** Objek error React Hook Form untuk field `party`. */
  errors: unknown;
};

function ModeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button type="button" size="sm" variant={active ? "default" : "outline"} onClick={onClick}>
      {children}
    </Button>
  );
}

function NewVendorFields({
  value,
  onChange,
  messages,
}: {
  value: NewParty;
  onChange: (value: NewParty) => void;
  messages: Record<string, string>;
}) {
  return (
    <div className="space-y-4">
      <PartyFieldsGrid
        value={value}
        onChange={onChange}
        messages={messages}
        idPrefix="vendor"
        nameLabel="Nama vendor"
      />
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-4 accent-primary"
          checked={value.saveToMaster}
          onChange={(event) => onChange({ ...value, saveToMaster: event.target.checked })}
        />
        Simpan ke master data Vendor & Customer
      </label>
    </div>
  );
}

export function VendorPicker({ value, onChange, initialVendor, errors }: Props) {
  const messages = toMessageMap(errors);

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <ModeButton
          active={value.source === "MASTER"}
          onClick={() => value.source !== "MASTER" && onChange(EMPTY_MASTER_PARTY)}
        >
          Pilih dari master
        </ModeButton>
        <ModeButton
          active={value.source === "NEW"}
          onClick={() => value.source !== "NEW" && onChange(EMPTY_NEW_PARTY)}
        >
          Input vendor baru
        </ModeButton>
      </div>

      {value.source === "MASTER" ? (
        <PartySearchSelect
          search={searchVendorsAction}
          initialParty={initialVendor}
          error={messages.partyId}
          searchLabel="Cari vendor"
          emptyHint='Tidak ada vendor yang cocok. Gunakan "Input vendor baru" jika belum terdaftar.'
          onSelect={(vendor) =>
            onChange(vendor ? { source: "MASTER", partyId: vendor.id } : EMPTY_MASTER_PARTY)
          }
        />
      ) : (
        <NewVendorFields value={value} onChange={onChange} messages={messages} />
      )}

      {messages.root ? <p className="text-sm text-destructive">{messages.root}</p> : null}
    </div>
  );
}