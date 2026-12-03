import { z } from 'zod';

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(8121),
  /** The sites allowed to send data to this API, comma-separated (e.g. the domain and the vercel.app address). */
  WEB_ORIGIN: z
    .string()
    .transform((v) => v.split(',').map((o) => o.trim()).filter(Boolean))
    .pipe(z.array(z.string().url().refine((o) => !o.endsWith('/'), 'Write the origin without a trailing slash')).min(1)),
  DATABASE_URL: z.string().min(1),
  /** Signs dashboard sessions. Make one with: openssl rand -hex 32 */
  JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters'),
  /** How long a dashboard sign-in lasts. */
  SESSION_HOURS: z.coerce.number().int().min(1).max(24 * 30).default(12),
  /** Set to 1 when the API runs behind one proxy (for the real client IP in rate limits). */
  TRUST_PROXY: z.coerce.number().int().min(0).max(1).default(0),
  /**
   * Email for each new Join request (optional: without SMTP_HOST nothing is sent).
   * Any mail account that allows SMTP works, e.g. Zoho: smtp.zoho.com, port 465, the full
   * address as user, and an app-specific password made in Zoho's security settings.
   */
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().default(465),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  /** The sender shown in the email; the SMTP user when empty. */
  SMTP_FROM: z.string().optional(),
  /** Who gets the email, comma-separated. */
  JOIN_NOTIFY_TO: z
    .string()
    .default('')
    .transform((v) => v.split(',').map((x) => x.trim()).filter(Boolean)),
});

export type Env = z.infer<typeof schema>;
export const ENV = Symbol('Env');

/** Reads and checks the environment once at startup; a bad value stops the app with a clear message. */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const parsed = schema.safeParse(source);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n');
    throw new Error(`Invalid environment:\n${problems}`);
  }
  return parsed.data;
}
