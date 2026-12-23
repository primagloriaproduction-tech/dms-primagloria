import Link from "next/link";
import { NativeSelect } from "@/components/forms/native-select";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  PARTY_ROLES,
  PARTY_ROLE_LABELS,
  PARTY_STATUS_FILTERS,
  PARTY_STATUS_LABELS,
} from "../party.constants";
import type { PartyFilters } from "../party.filters";

export function PartyFilterBar({ filters }: { filters: PartyFilters }) {
  return (
    <form method="get" action="/parties" className="flex flex-wrap items-center gap-2">
      <Input
        name="q"
        defaultValue={filters.search}
        placeholder="Cari nama, kontak, email, NPWP"
        className="w-64"
      />
      <NativeSelect name="role" defaultValue={filters.role ?? ""} className="w-40">
        <option value="">Semua role</option>
        {PARTY_ROLES.map((role) => (
          <option key={role} value={role}>
            {PARTY_ROLE_LABELS[role]}
          </option>
        ))}
      </NativeSelect>
      <NativeSelect name="status" defaultValue={filters.status} className="w-36">
        {PARTY_STATUS_FILTERS.map((status) => (
          <option key={status} value={status}>
            {PARTY_STATUS_LABELS[status]}
          </option>
        ))}
      </NativeSelect>
      <Button type="submit">Cari</Button>
      <Link href="/parties" className={buttonVariants({ variant: "ghost" })}>
        Reset
      </Link>
    </form>
  );
}