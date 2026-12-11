import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().url().optional(),
  SESSION_SECRET: z.string().min(32).optional(),
  PYTHON_QRCODE_PATH: z.string().optional(),
  TIMELY_AI_API_KEY: z.string().min(1).optional(),
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),
  SINGLE_PERFORMANCE_EVENT_SLUG: z.string().min(1).default("wooah-art-lab-1"),
});

export const env = envSchema.parse(process.env);
