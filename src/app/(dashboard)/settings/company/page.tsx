import type { Metadata } from "next";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CompanyLogoCard } from "@/features/company/components/company-logo-card";
import { CompanyProfileForm } from "@/features/company/components/company-profile-form";
import { toFormValues } from "@/features/company/company.mapper";
import { getCompanyProfile } from "@/features/company/services/company.service";
import { requireUser } from "@/server/auth/dal";

export const metadata: Metadata = { title: "Profil Perusahaan" };

export default async function CompanySettingsPage() {
  await requireUser();
  const profile = await getCompanyProfile();

  // ?v=<key> memaksa browser memuat ulang gambar saat logo diganti.
  const logoUrl = profile.logoStorageKey
    ? `/api/company/logo?v=${encodeURIComponent(profile.logoStorageKey)}`
    : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Profil Perusahaan</h1>
        <p className="text-sm text-muted-foreground">
          Identitas ini dipakai otomatis pada dokumen PO dan BAST.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Identitas</CardTitle>
            <CardDescription>
              Perubahan hanya berlaku untuk dokumen baru. Dokumen yang sudah terbit tidak berubah.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CompanyProfileForm defaultValues={toFormValues(profile)} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Logo</CardTitle>
            <CardDescription>Tampil pada dokumen PO.</CardDescription>
          </CardHeader>
          <CardContent>
            <CompanyLogoCard logoUrl={logoUrl} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}