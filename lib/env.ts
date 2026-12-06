import { z } from "zod";

/**
 * Central environment validation for VoxTree.
 * Import this module early (e.g. in middleware.ts or instrumentation.ts)
 * to fail fast when required configuration is missing.
 *
 * Required variables must be set in every environment. In production,
 * missing values throw immediately; in development/test they can be
 * absent to allow mock/simulation modes.
 */

const envSchema = z.object({
  // App
  NEXT_PUBLIC_APP_URL: z.string().url(),

  // Database & Auth (local stack: Postgres + Auth.js). These used to be
  // read as raw process.env in lib/db and by Auth.js, outside this
  // schema — so a missing AUTH_SECRET was only discovered at first
  // login instead of at boot. AUTH_SECRET keys the session JWTs, the
  // upload-token HMACs, and (as fallback) the consent audit digests, so
  // in production validateEnv() fails closed on it: it is a required
  // field here, and shorter than 32 characters is rejected outright.
  DATABASE_URL: z.string().min(1),
  AUTH_SECRET: z
    .string()
    .min(32, "AUTH_SECRET must be at least 32 characters"),
  AUTH_URL: z.string().url().optional(),
  NEXTAUTH_URL: z.string().url().optional(),
  // Optional dedicated salt for consent audit digests (lib/consent.ts).
  // Falls back to AUTH_SECRET; in production one of the two must be set.
  CONSENT_HASH_SALT: z.string().min(1).optional(),

  // Stripe
  NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY: z.string().min(1),
  STRIPE_SECRET_KEY: z.string().min(1),
  STRIPE_WEBHOOK_SECRET: z.string().min(1),
  STRIPE_FAMILY_MONTHLY_PRICE_ID: z.string().min(1),
  STRIPE_FAMILY_ANNUAL_PRICE_ID: z.string().min(1),
  STRIPE_PREMIUM_MONTHLY_PRICE_ID: z.string().min(1),
  STRIPE_PREMIUM_ANNUAL_PRICE_ID: z.string().min(1),
  // Pilot price ($29.99/month), created by
  // scripts/stripe-bootstrap-pilot.mjs. Optional: pilot checkout is
  // wired (Nov 2026) but only usable after this bootstrap has run
  // with a TEST-mode key; the checkout route throws a clear
  // configuration error if a pilot checkout is attempted while it
  // is unset. Live keys/prices are a separate launch sign-off.
  STRIPE_PILOT_PRICE_ID: z.string().min(1).optional(),

  // Transactional email — Resend (lib/email.ts sendEmail). Optional:
  // without RESEND_API_KEY, direct sends (e.g. the waitlist
  // confirmation) are a logged no-op and signups still succeed.
  // EMAIL_FROM must use a domain verified in Resend.
  RESEND_API_KEY: z.string().min(1).optional(),
  EMAIL_FROM: z.string().min(1).optional(),

  // Voice — self-hosted SeedVC service (workers/seedvc).
  // Optional: lib/seedvc.ts defaults to http://localhost:8001.
  SEEDVC_SERVICE_URL: z.string().url().optional(),

  // Replicate
  REPLICATE_API_TOKEN: z.string().min(1),
  REPLICATE_WEBHOOK_SECRET: z.string().min(1),

  // GCS
  GOOGLE_CLOUD_PROJECT_ID: z.string().min(1),
  GOOGLE_CLOUD_CLIENT_EMAIL: z.string().email(),
  GOOGLE_CLOUD_PRIVATE_KEY: z.string().min(1),
  GCS_BUCKET_NAME: z.string().min(1),

  // Optional
  NODE_ENV: z.enum(["development", "production", "test"]).optional(),
  SIMULATION_MODE: z.enum(["true", "false"]).optional(),
  HEDRA_API_KEY: z.string().min(1).optional(),
  FEATURE_VISUAL_CLONING: z.enum(["true", "false"]).optional(),
  FEATURE_SINGING_VOICE: z.enum(["true", "false"]).optional(),
  FEATURE_TALKING_VIDEO: z.enum(["true", "false"]).optional(),
}).superRefine((env, ctx) => {
  if (env.NODE_ENV !== "production") return;
  if (env.SIMULATION_MODE === "true") {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["SIMULATION_MODE"], message: "Simulation is forbidden in production" });
  }
  if (env.FEATURE_TALKING_VIDEO === "true" && !env.HEDRA_API_KEY) {
    ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["HEDRA_API_KEY"], message: "Required when talking video is enabled" });
  }
});

export type Env = z.infer<typeof envSchema>;

let cachedEnv: Env | null = null;
let cachedError: string | null = null;

export function validateEnv(): Env {
  if (cachedEnv) return cachedEnv;
  if (cachedError) throw new Error(cachedError);

  const result = envSchema.safeParse(process.env);

  if (!result.success) {
    const issues = result.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");

    const message =
      `Missing or invalid environment variables:\n${issues}\n\n` +
      `Copy .env.local.example to .env.local and fill in all required values.\n` +
      `See README.md for setup instructions.`;

    // In production, fail hard. In development/test, warn but allow simulation modes.
    if (process.env.NODE_ENV === "production") {
      cachedError = message;
      throw new Error(message);
    }

    // In non-production, throw only if we're explicitly asked to validate
    // (e.g. via VALIDATE_ENV_ON_START=true). Otherwise return partial env
    // and let simulation fallbacks handle missing values with warnings.
    if (process.env.VALIDATE_ENV_ON_START === "true") {
      cachedError = message;
      throw new Error(message);
    }

    // Return what we have; callers should use isProduction() guards for simulation
    // We still cache the error for later inspection
    cachedError = message;
    // For type safety, return parsed data with defaults for optional fields
    // This allows dev/test to run without all vars
    return process.env as unknown as Env;
  }

  cachedEnv = result.data;
  return cachedEnv;
}

/**
 * Returns true if running in production. Use this to gate simulation fallbacks.
 */
export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

/**
 * Assert that simulation mode is allowed. Throws in production if simulation
 * fallback is attempted, regardless of SIMULATION_MODE.
 */
export function assertSimulationAllowed(context: string): void {
  if (isProduction()) {
    throw new Error(
      `${context} cannot use simulation behavior in production. Configure the real integration or disable the feature.`
    );
  }
}

/**
 * Reset cache (for tests).
 */
export function __resetEnvCache(): void {
  cachedEnv = null;
  cachedError = null;
}
