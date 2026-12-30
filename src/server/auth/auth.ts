import "server-only";
import { betterAuth } from "better-auth";
import { recordAudit } from "@/features/audit/audit.service";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { prisma } from "@/server/db";
import { env } from "@/server/env";
import { hashPassword, verifyPassword } from "./password";
import { PASSWORD_MIN_LENGTH } from "@/lib/schemas/password";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { buildFailedLoginAudit } from "./failed-login";

export const auth = betterAuth({
  secret: env.BETTER_AUTH_SECRET,
  baseURL: env.BETTER_AUTH_URL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    disableSignUp: true, // akun hanya dibuat admin lewat seed / manajemen user
    minPasswordLength: PASSWORD_MIN_LENGTH,
    password: {
      hash: hashPassword,
      verify: ({ hash, password }) => verifyPassword(hash, password),
    },
  },

  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "ADMIN", input: false },
      isActive: { type: "boolean", defaultValue: true, input: false },
    },
  },

  session: {
    expiresIn: 60 * 60 * 12, // 12 jam (dapat disesuaikan)
    updateAge: 60 * 60,
  },

  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
    },
  },

  hooks: {
    after: createAuthMiddleware(async (ctx) => {
      const isFailedSignIn =
        ctx.path === "/sign-in/email" && ctx.context.returned instanceof APIError;
      if (!isFailedSignIn) return;

      // Kegagalan audit tidak boleh mengubah respons login.
      try {
        await recordAudit(buildFailedLoginAudit(ctx.body, ctx.headers));
      } catch (error) {
        console.error("Gagal mencatat audit login gagal", error);
      }
    }),
  },

  databaseHooks: {
    session: {
      create: {
        // Akun nonaktif tidak boleh mendapat sesi baru.
        before: async (session) => {
          const user = await prisma.user.findUnique({
            where: { id: session.userId },
            select: { isActive: true },
          });
          if (!user?.isActive) return false;
        },
        after: async (session) => {
          await prisma.user.update({
            where: { id: session.userId },
            data: { lastLoginAt: new Date() },
          });
          await recordAudit({
            userId: session.userId,
            action: "auth.login",
            entityType: "User",
            entityId: session.userId,
            ipAddress: session.ipAddress,
          });
        },
      },
    },
  },

  plugins: [nextCookies()], // harus plugin terakhir
});