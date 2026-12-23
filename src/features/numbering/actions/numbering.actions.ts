"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/server/action";
import { requireUser } from "@/server/auth/dal";
import { documentTypeSchema, numberingConfigSchema } from "../schemas/numbering.schema";
import { updateNumberingConfig } from "../services/numbering.service";

export async function updateNumberingConfigAction(documentType: string, input: unknown) {
  return runAction(async () => {
    const user = await requireUser();

    await updateNumberingConfig(
      user.id,
      documentTypeSchema.parse(documentType),
      numberingConfigSchema.parse(input),
    );
    revalidatePath("/settings/numbering");
  });
}