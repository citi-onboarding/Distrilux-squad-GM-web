import { z } from "zod";

export const envSchema = z.object({
  VITE_APP_NAME: z.string().trim().min(1).default("Distrilux"),
  VITE_APP_URL: z.url().default("http://localhost:5173"),
  VITE_API_URL: z.url().default("http://localhost:3001"),
  VITE_APP_ENVIRONMENT: z
    .enum(["development", "test", "production"])
    .default("development"),
});

export type Env = z.infer<typeof envSchema>;

export type AppEnvironment = Env["VITE_APP_ENVIRONMENT"];

function parseEnv<TSchema extends z.ZodType>(
  schema: TSchema,
  values: unknown,
): z.output<TSchema> {
  const result = schema.safeParse(values);

  if (!result.success) {
    throw new Error(
      `Invalid environment variables:\n${z.prettifyError(result.error)}`,
    );
  }

  return result.data;
}

export function parseEnvironment(values: unknown): Env {
  return parseEnv(envSchema, values);
}
