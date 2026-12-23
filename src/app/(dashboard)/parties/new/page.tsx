import type { Metadata } from "next";
import { PartyForm } from "@/features/parties/components/party-form";
import { EMPTY_PARTY_FORM } from "@/features/parties/party.mapper";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Tambah Vendor/Customer" };

export default async function NewPartyPage() {
  await requireUser();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Tambah Vendor/Customer</h1>
      <PartyForm defaultValues={EMPTY_PARTY_FORM} />
    </div>
  );
}