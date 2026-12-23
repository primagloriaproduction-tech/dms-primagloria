import type { Metadata } from "next";
import { getCompanyProfile } from "@/features/company/services/company.service";
import { PoForm } from "@/features/purchase-order/components/po-form";
import { buildEmptyPoForm } from "@/features/purchase-order/po.mapper";
import { getJakartaDateOnly } from "@/lib/format-date";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Buat Purchase Order" };

export default async function NewPurchaseOrderPage() {
  await requireUser();
  const company = await getCompanyProfile();

  const defaultValues = buildEmptyPoForm(getJakartaDateOnly(), company.defaultPoTerms ?? "");

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-semibold">Buat Purchase Order</h1>
      <PoForm defaultValues={defaultValues} initialVendor={null} />
    </div>
  );
}