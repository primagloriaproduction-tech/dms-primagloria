import "server-only";
import { recordAudit } from "@/features/audit/audit.service";
import { collapseWhitespace, emptyToNull } from "@/lib/text";
import { diffFields } from "@/lib/diff";
import { prisma } from "@/server/db";
import { NotFoundError } from "@/server/errors";
import { buildStorageKey, storage } from "@/server/storage";
import { validateImageUpload } from "@/server/uploads/image-upload";
import { COMPANY_LOGO_MAX_BYTES, COMPANY_PROFILE_ID } from "../company.constants";
import type { CompanyProfileValues } from "../company.types";
import {
  findCompanyProfile,
  saveCompanyLogo,
  saveCompanyProfile,
} from "../repositories/company.repository";
import type { CompanyProfileInput } from "../schemas/company.schema";
import { toCompanySnapshot, type CompanySnapshot } from "../company-snapshot";

const PROFILE_FIELDS = [
  "companyName",
  "legalName",
  "address",
  "phone",
  "email",
  "website",
  "taxNumber",
  "defaultPoTerms",
  "defaultBastStatementGoods",
  "defaultBastStatementWork",
  "defaultBastStatementServices",
  "defaultSignerName",
  "defaultSignerTitle",
  "defaultBastNotes",
] as const;

function toProfileValues(input: CompanyProfileInput): CompanyProfileValues {
  return {
    companyName: input.companyName,
    legalName: emptyToNull(input.legalName),
    address: input.address,
    phone: emptyToNull(input.phone),
    email: emptyToNull(input.email),
    website: emptyToNull(input.website),
    taxNumber: emptyToNull(collapseWhitespace(input.taxNumber)),
    defaultPoTerms: emptyToNull(input.defaultPoTerms),
    defaultBastStatementGoods: emptyToNull(input.defaultBastStatementGoods),
    defaultBastStatementWork: emptyToNull(input.defaultBastStatementWork),
    defaultBastStatementServices: emptyToNull(input.defaultBastStatementServices),
    defaultSignerName: emptyToNull(input.defaultSignerName),
    defaultSignerTitle: emptyToNull(input.defaultSignerTitle),
    defaultBastNotes: emptyToNull(input.defaultBastNotes),
  };
}

export async function getCompanyProfile() {
  const profile = await findCompanyProfile();
  if (!profile) {
    throw new NotFoundError("Profil perusahaan belum diinisialisasi. Jalankan: npm run db:seed");
  }
  return profile;
}

export async function updateCompanyProfile(userId: string, input: CompanyProfileInput) {
  const next = toProfileValues(input);
  const current = await getCompanyProfile();

  const changes = diffFields(current, next, PROFILE_FIELDS);
  if (Object.keys(changes).length === 0) return;

  await prisma.$transaction(async (tx) => {
    await saveCompanyProfile(next, userId, tx);
    await recordAudit(
      {
        userId,
        action: "company.update",
        entityType: "CompanyProfile",
        entityId: COMPANY_PROFILE_ID,
        metadata: { changes },
      },
      tx,
    );
  });
}

export async function uploadCompanyLogo(userId: string, file: File | null) {
  const image = await validateImageUpload(file, {
    maxBytes: COMPANY_LOGO_MAX_BYTES,
    fieldName: "logo",
  });
  const current = await getCompanyProfile();
  const newKey = buildStorageKey("company", image.extension);

  await storage.put(newKey, image.buffer);

  try {
    await prisma.$transaction(async (tx) => {
      await saveCompanyLogo(newKey, image.mimeType, userId, tx);
      await recordAudit(
        {
          userId,
          action: "company.logo.update",
          entityType: "CompanyProfile",
          entityId: COMPANY_PROFILE_ID,
          metadata: {
            previousKey: current.logoStorageKey,
            newKey,
            sizeBytes: image.sizeBytes,
          },
        },
        tx,
      );
    });
  } catch (error) {
    await storage.delete(newKey); // jangan tinggalkan file yatim jika DB gagal
    throw error;
  }
}

export async function getCompanyLogo() {
  const profile = await getCompanyProfile();
  if (!profile.logoStorageKey || !profile.logoMimeType) return null;

  const buffer = await storage.get(profile.logoStorageKey);
  return buffer ? { buffer, mimeType: profile.logoMimeType } : null;
}

export async function getCompanySnapshot(): Promise<CompanySnapshot> {
  return toCompanySnapshot(await getCompanyProfile());
}

/** Memuat logo berdasarkan snapshot, bukan profil saat ini, agar PDF lama tetap konsisten. */
export async function loadSnapshotLogo(company: CompanySnapshot) {
  if (!company.logoStorageKey || !company.logoMimeType) return null;

  const buffer = await storage.get(company.logoStorageKey);
  return buffer ? { buffer, mimeType: company.logoMimeType } : null;
}