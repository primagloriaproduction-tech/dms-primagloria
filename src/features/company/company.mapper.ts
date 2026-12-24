import type { CompanyProfileValues } from "./company.types";
import type { CompanyProfileInput } from "./schemas/company.schema";

export function toFormValues(profile: CompanyProfileValues): CompanyProfileInput {
  return {
    companyName: profile.companyName,
    legalName: profile.legalName ?? "",
    address: profile.address,
    phone: profile.phone ?? "",
    email: profile.email ?? "",
    website: profile.website ?? "",
    taxNumber: profile.taxNumber ?? "",
    defaultPoTerms: profile.defaultPoTerms ?? "",
    defaultBastStatementGoods: profile.defaultBastStatementGoods ?? "",
    defaultBastStatementWork: profile.defaultBastStatementWork ?? "",
    defaultBastStatementServices: profile.defaultBastStatementServices ?? "",
    defaultSignerName: profile.defaultSignerName ?? "",
    defaultSignerTitle: profile.defaultSignerTitle ?? "",
    defaultBastNotes: profile.defaultBastNotes ?? "",
  };
}