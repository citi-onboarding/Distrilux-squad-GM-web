import { z } from "zod";

import { USER_ROLES } from "../types/auth";

export const userRoleSchema = z.enum(USER_ROLES);

export const authenticatedUserSchema = z.strictObject({
  id: z.uuid(),
  nome: z.string().min(1),
  email: z.email(),
  papel: userRoleSchema,
  vendedorErp: z.string().min(1).nullable(),
});

export const authUserResponseSchema = z.strictObject({
  user: authenticatedUserSchema,
});

export const loginChallengeSchema = z.strictObject({
  challenge: z.string().min(1),
  expiresAt: z.iso.datetime(),
  next: z.enum(["change-password", "enroll", "verify"]),
});

export const twoFactorSetupSchema = z.strictObject({
  otpauthUri: z.string().startsWith("otpauth://totp/"),
  secret: z.string().regex(/^[A-Z2-7]+$/),
});

export const enrolledSessionSchema = z.strictObject({
  user: authenticatedUserSchema,
  recoveryCodes: z.array(z.string().min(1)).length(10),
});

export const emptyResponseSchema = z.undefined();
