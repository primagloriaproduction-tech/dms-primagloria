"use server";

import { revalidatePath } from "next/cache";
import { runAction } from "@/server/action";
import { requireUser } from "@/server/auth/dal";
import {
  changePasswordSchema,
  createUserSchema,
  resetPasswordSchema,
} from "../schemas/user.schema";
import {
  changeOwnPassword,
  createUser,
  resetUserPassword,
  setUserActive,
} from "../services/user.service";

const USERS_PATH = "/settings/users";

export async function createUserAction(input: unknown) {
  return runAction(async () => {
    const actor = await requireUser();
    const user = await createUser(actor.id, createUserSchema.parse(input));
    revalidatePath(USERS_PATH);
    return user;
  });
}

export async function setUserActiveAction(id: string, isActive: boolean) {
  return runAction(async () => {
    const actor = await requireUser();
    await setUserActive(actor.id, id, isActive);
    revalidatePath(USERS_PATH);
  });
}

export async function resetUserPasswordAction(id: string, input: unknown) {
  return runAction(async () => {
    const actor = await requireUser();
    await resetUserPassword(actor.id, id, resetPasswordSchema.parse(input));
  });
}

export async function changeOwnPasswordAction(input: unknown) {
  return runAction(async () => {
    const user = await requireUser();
    await changeOwnPassword(user.id, changePasswordSchema.parse(input));
  });
}