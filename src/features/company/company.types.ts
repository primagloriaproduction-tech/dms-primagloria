/** Field profil yang bisa diedit. Dipakai bersama oleh repository, service, dan mapper. */
export type CompanyProfileValues = {
  companyName: string;
  legalName: string | null;
  address: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  taxNumber: string | null;
  defaultPoTerms: string | null;
  defaultBastStatementGoods: string | null;
  defaultBastStatementWork: string | null;
  defaultBastStatementServices: string | null;
  defaultSignerName: string | null;
  defaultSignerTitle: string | null;
  defaultBastNotes: string | null;
};