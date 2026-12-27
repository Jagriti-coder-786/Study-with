import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config({ path: '../.env' });
dotenv.config();

const DEV_ACCESS_FALLBACK = 'dev_access_secret_change_me_in_prod';
const DEV_REFRESH_FALLBACK = 'dev_refresh_secret_change_me_in_prod';

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().positive().default(5000),
    MONGODB_URI: z.string().min(1).optional(),
    JWT_ACCESS_SECRET: z.string().min(16).default(DEV_ACCESS_FALLBACK),
    JWT_REFRESH_SECRET: z.string().min(16).default(DEV_REFRESH_FALLBACK),
    JWT_ACCESS_EXPIRES_IN: z.string().default('15m'),
    JWT_REFRESH_EXPIRES_IN: z.string().default('7d'),
    CLIENT_URL: z.string().url().default('http://localhost:5173'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (!data.MONGODB_URI) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['MONGODB_URI'],
          message: 'MONGODB_URI is required in production',
        });
      }
      if (data.JWT_ACCESS_SECRET.length < 32 || data.JWT_ACCESS_SECRET === DEV_ACCESS_FALLBACK) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET must be at least 32 characters and not a dev fallback in production',
        });
      }
      if (data.JWT_REFRESH_SECRET.length < 32 || data.JWT_REFRESH_SECRET === DEV_REFRESH_FALLBACK) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET must be at least 32 characters and not a dev fallback in production',
        });
      }
    }
  });

export function validateEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    throw new Error(
      `Invalid environment configuration: ${JSON.stringify(parsed.error.flatten().fieldErrors)}`
    );
  }
  return parsed.data;
}

let env;
try {
  env = validateEnv(process.env);
} catch (err) {
  console.error(err.message);
  process.exit(1);
}

export { env };
