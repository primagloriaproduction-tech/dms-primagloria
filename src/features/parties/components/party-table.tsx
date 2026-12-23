import Link from "next/link";
import { DataTable, type Column } from "@/components/data-table/data-table";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { PARTY_ROLE_LABELS } from "../party.constants";
import type { PartyWithRoles } from "../party.types";
import { ActiveToggleButton } from "@/components/forms/active-toggle-button";
import { setPartyActiveAction } from "../actions/party.actions";

const columns: Column<PartyWithRoles>[] = [
  {
    key: "name",
    header: "Nama",
    cell: (party) => (
      <Link href={`/parties/${party.id}/edit`} className="font-medium hover:underline">
        {party.name}
      </Link>
    ),
  },
  {
    key: "roles",
    header: "Role",
    cell: (party) => (
      <div className="flex gap-1">
        {party.roles.map(({ role }) => (
          <Badge key={role} variant="secondary">
            {PARTY_ROLE_LABELS[role]}
          </Badge>
        ))}
      </div>
    ),
  },
  {
    key: "contact",
    header: "Kontak",
    cell: (party) => (
      <div className="text-sm">
        <p>{party.contactName ?? "-"}</p>
        {party.phone && <p className="text-muted-foreground">{party.phone}</p>}
      </div>
    ),
  },
  { key: "email", header: "Email", cell: (party) => party.email ?? "-" },
  {
    key: "status",
    header: "Status",
    cell: (party) => (
      <Badge variant={party.isActive ? "default" : "outline"}>
        {party.isActive ? "Aktif" : "Nonaktif"}
      </Badge>
    ),
  },
  {
    key: "actions",
    header: "",
    className: "text-right",
    cell: (party) => (
      <div className="flex justify-end gap-1">
        <Link
          href={`/parties/${party.id}/edit`}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          Ubah
        </Link>
        <ActiveToggleButton
          itemName={party.name}
          isActive={party.isActive}
          action={setPartyActiveAction.bind(null, party.id)}
        />
      </div>
    ),
  },
];

export function PartyTable({ items }: { items: PartyWithRoles[] }) {
  return (
    <DataTable
      columns={columns}
      rows={items}
      getRowKey={(party) => party.id}
      emptyMessage="Belum ada data yang cocok."
    />
  );
}