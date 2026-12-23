import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PartyForm } from "@/features/parties/components/party-form";
import { toPartyFormValues } from "@/features/parties/party.mapper";
import { findParty } from "@/features/parties/services/party.service";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Ubah Vendor/Customer" };

export default async function EditPartyPage({ params }: { params: Promise<{ id: string }> }) {
  await requireUser();

  const { id } = await params;
  const party = await findParty(id);
  if (!party) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Ubah Vendor/Customer</h1>
      <PartyForm partyId={party.id} defaultValues={toPartyFormValues(party)} />
    </div>
  );
}