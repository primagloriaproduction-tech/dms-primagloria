"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/server/action";
import { requireUser } from "@/server/auth/dal";
import { companyProfileSchema } from "../schemas/company.schema";
import { updateCompanyProfile, uploadCompanyLogo } from "../services/company.service";

const COMPANY_SETTINGS_PATH = "/settings/company";

export async function updateCompanyProfileAction(input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    const data = companyProfileSchema.parse(input);

    await updateCompanyProfile(user.id, data);
    revalidatePath(COMPANY_SETTINGS_PATH);
  });
}

export async function uploadCompanyLogoAction(formData: FormData) {
  return runAction(async () => {
    const user = await requireUser();
    const file = formData.get("logo");

    await uploadCompanyLogo(user.id, file instanceof File ? file : null);
    revalidatePath(COMPANY_SETTINGS_PATH);
  });
}