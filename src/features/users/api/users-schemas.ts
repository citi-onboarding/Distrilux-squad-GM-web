import { z } from "zod";

import { MANAGED_USER_ROLES } from "../types/user";

const managedUserRoleSchema = z.enum(MANAGED_USER_ROLES);

export const managedUserSchema = z.strictObject({
  id: z.uuid(),
  nome: z.string().min(1),
  email: z.email(),
  papel: managedUserRoleSchema,
  vendedorErp: z.string().min(1).nullable(),
  ativo: z.boolean(),
  mustChangePassword: z.boolean(),
  twoFactorEnabled: z.boolean(),
  createdAt: z.iso.datetime(),
});

export const usersListResponseSchema = z.strictObject({
  users: z.array(managedUserSchema),
  erpSellers: z.array(z.string().min(1)),
});

export const createUserResponseSchema = z.strictObject({
  user: managedUserSchema,
  initialPassword: z.string().min(1),
});

export const updateUserResponseSchema = z.strictObject({
  user: managedUserSchema,
  revokedSessions: z.int().nonnegative(),
});

export const resetUserTwoFactorResponseSchema = z.strictObject({
  user: managedUserSchema,
  revokedSessions: z.int().nonnegative(),
  deletedRecoveryCodes: z.int().nonnegative(),
  endedChallenges: z.int().nonnegative(),
});
