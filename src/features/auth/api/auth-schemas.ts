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

export const emptyResponseSchema = z.undefined();
