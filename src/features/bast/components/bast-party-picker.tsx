"use client";

import { toMessageMap } from "@/components/forms/form-errors";
import { NativeSelect } from "@/components/forms/native-select";
import { Button } from "@/components/ui/button";
import { searchPartiesAction } from "@/features/parties/actions/party.actions";
import { PartyFieldsGrid } from "@/features/parties/components/party-fields-grid";
import { PartySearchSelect } from "@/features/parties/components/party-search-select";
import {
  PARTY_ROLES,
  PARTY_ROLE_LABELS,
  type PartyRoleValue,
} from "@/features/parties/party.constants";
import type { PartyOption } from "@/features/parties/party.types";
import type { BastPartyInput } from "../schemas/bast-draft.schema";

type NewParty = Extract<BastPartyInput, { source: "NEW" }>;

const COMPANY_PARTY: BastPartyInput = { source: "COMPANY" };
const EMPTY_MASTER_PARTY: BastPartyInput = { source: "MASTER", partyId: "" };

const emptyNewParty = (role: PartyRoleValue): NewParty => ({
  source: "NEW",
  name: "",
  address: "",
  phone: "",
  email: "",
  taxNumber: "",
  contactName: "",
  saveToMaster: true, // pihak yang diketik biasanya dipakai lagi
  role,
});

type Props = {
  idPrefix: string;
  value: BastPartyInput;
  /** `masterContactName` terisi saat pihak dipilih dari master, untuk isian awal penandatangan. */
  onChange: (value: BastPartyInput, masterContactName?: string) => void;
  initialParty: PartyOption | null;
  companyName: string;
  /** Sisi lain sudah memakai perusahaan, jadi opsi ini tidak tersedia di sisi ini. */
  companyDisabled: boolean;
  defaultRole: PartyRoleValue;
  /** Objek error React Hook Form untuk field pihak ini. */
  errors: unknown;
};

function ModeButton({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <Button
      type="button"
      size="sm"
      variant={active ? "default" : "outline"}
      disabled={disabled}
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

function NewPartyFields({
  idPrefix,
  value,
  onChange,
  messages,
}: {
  idPrefix: string;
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
        idPrefix={idPrefix}
        nameLabel="Nama pihak"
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

      {value.saveToMaster ? (
        <div className="max-w-xs space-y-2">
          <label htmlFor={`${idPrefix}-role`} className="text-sm font-medium">
            Disimpan sebagai
          </label>
          <NativeSelect
            id={`${idPrefix}-role`}
            value={value.role}
            onChange={(event) => onChange({ ...value, role: event.target.value as PartyRoleValue })}
          >
            {PARTY_ROLES.map((role) => (
              <option key={role} value={role}>
                {PARTY_ROLE_LABELS[role]}
              </option>
            ))}
          </NativeSelect>
        </div>
      ) : null}
    </div>
  );
}

export function BastPartyPicker({
  idPrefix,
  value,
  onChange,
  initialParty,
  companyName,
  companyDisabled,
  defaultRole,
  errors,
}: Props) {
  const messages = toMessageMap(errors);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <ModeButton
          active={value.source === "COMPANY"}
          disabled={companyDisabled && value.source !== "COMPANY"}
          onClick={() => value.source !== "COMPANY" && onChange(COMPANY_PARTY)}
        >
          Perusahaan kami
        </ModeButton>
        <ModeButton
          active={value.source === "MASTER"}
          onClick={() => value.source !== "MASTER" && onChange(EMPTY_MASTER_PARTY)}
        >
          Pilih dari master
        </ModeButton>
        <ModeButton
          active={value.source === "NEW"}
          onClick={() => value.source !== "NEW" && onChange(emptyNewParty(defaultRole))}
        >
          Input pihak baru
        </ModeButton>
      </div>

      {value.source === "COMPANY" ? (
        <div className="rounded-md border bg-muted/40 p-3 text-sm">
          <p className="font-medium">{companyName}</p>
          <p className="text-muted-foreground">
            Identitas diambil dari Profil Perusahaan dan dibekukan saat dokumen diterbitkan.
          </p>
        </div>
      ) : null}

      {value.source === "MASTER" ? (
        <PartySearchSelect
          search={searchPartiesAction}
          initialParty={initialParty}
          error={messages.partyId}
          searchLabel="Cari pihak"
          emptyHint='Tidak ada pihak yang cocok. Gunakan "Input pihak baru" jika belum terdaftar.'
          onSelect={(party) =>
            party
              ? onChange({ source: "MASTER", partyId: party.id }, party.contactName ?? "")
              : onChange(EMPTY_MASTER_PARTY)
          }
        />
      ) : null}

      {value.source === "NEW" ? (
        <NewPartyFields idPrefix={idPrefix} value={value} onChange={onChange} messages={messages} />
      ) : null}

      {messages.root ? <p className="text-sm text-destructive">{messages.root}</p> : null}
    </div>
  );
}