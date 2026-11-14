import { type Env, getRuntimeEnv } from "@workers/shared/bindings";
import { z } from "zod/v3";

import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { normalizeProviderCredential } from "~/lib/provider-credentials";

/**
 * Server environment schema definition with validation rules
 */
const serverEnvSchema = z
  .object({
    ENVIRONMENT: z
      .enum(["development", "staging", "production"])
      .default("development"),

    // Better Auth
    BETTER_AUTH_SECRET: z.string().min(1),
    BETTER_AUTH_URL: z.string().min(1),
    // Dedicated application base URL (emails/links)
    APP_BASE_URL: z.string().url().optional(),
    GOOGLE_CLIENT_ID: z.string().min(1),
    GOOGLE_CLIENT_SECRET: z.string().min(1),

    SESSION_MAX_AGE_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(60 * 60 * 24 * 14),
    SESSION_UPDATE_AGE_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(60 * 60 * 12),
    SESSION_FRESH_AGE_SECONDS: z.coerce
      .number()
      .int()
      .nonnegative()
      .default(5 * 60),
    SESSION_COOKIE_CACHE_MAX_AGE_SECONDS: z.coerce
      .number()
      .int()
      .nonnegative()
      .default(5 * 60),
    GEMINI_API_KEY: z.string().default(""),
    GEMINI_MODEL: z.string().min(1).default("gemini-4-hydrogen"),
    PATIENT_ASSISTANT_AI_RELEASE_APPROVED: z.string().default("false"),
    OPENAI_API_KEY: z.string().optional(),
    OPENAI_BASE_URL: z.string().url().default("https://openrouter.ai/api/v1"),
    OPENAI_MODEL: z.string().optional(),
    GENAI_PROVIDER_MODE: z.enum(["google", "openai"]).default("google"),
    LLM_CACHE_ENCRYPTION_KEYS: z.string().min(1),
    LLM_CACHE_ACTIVE_KEY_VERSION: z.coerce.number().int().positive().default(1),
    LLM_CACHE_DEFAULT_TTL_SECONDS: z.coerce
      .number()
      .int()
      .positive()
      .default(24 * 60 * 60),

    // Admin configuration
    ADMIN_USER_IDS: z
      .string()
      .optional()
      .default("admin_user_default")
      .transform((val) => val.split(",").map((id) => id.trim())),

    // Stripe billing configuration
    STRIPE_SECRET_KEY: z.string().min(1).optional(),
    STRIPE_WEBHOOK_SECRET: z.string().min(1).optional(),
    STRIPE_PUBLISHABLE_KEY: z.string().min(1).optional(),
    STRIPE_PRODUCT_ID: z.string().min(1).optional(),
    CREDIT_PRICE_CENTS: z.coerce.number().int().positive().default(100), // $1 per credit
    FREE_TRIAL_CREDITS: z.coerce.number().int().nonnegative().default(200), // 200 free credits on signup

    // Add other server-only variables here...
  })
  .superRefine((values, context) => {
    if (values.ENVIRONMENT !== "staging" && !values.GEMINI_API_KEY) {
      context.addIssue({
        code: "custom",
        message: "GEMINI_API_KEY is required outside staging",
        path: ["GEMINI_API_KEY"],
      });
    }
  });

type ServerEnvValues = z.infer<typeof serverEnvSchema>;

/**
 * Normalize billing-related env vars so legacy configurations still work
 */
function normalizeBillingConfig(
  values: ServerEnvValues,
  rawEnv: Record<string, unknown>,
): Pick<ServerEnvValues, "CREDIT_PRICE_CENTS" | "FREE_TRIAL_CREDITS"> {
  let creditPriceCents = values.CREDIT_PRICE_CENTS;
  let freeTrialCredits = values.FREE_TRIAL_CREDITS;

  const priceWasExplicit =
    rawEnv.CREDIT_PRICE_CENTS !== undefined &&
    rawEnv.CREDIT_PRICE_CENTS !== null &&
    `${rawEnv.CREDIT_PRICE_CENTS}` !== "";

  // Legacy deployments stored price per analysis rather than per credit (9 credits)
  const looksLikeLegacyPrice =
    priceWasExplicit && creditPriceCents >= CREDITS_PER_ANALYSIS * 100;

  if (looksLikeLegacyPrice) {
    const convertedPrice = Math.max(
      1,
      Math.round(creditPriceCents / CREDITS_PER_ANALYSIS),
    );
    if (convertedPrice !== creditPriceCents) {
      const perCreditDollars = (convertedPrice / 100).toFixed(2);
      console.warn(
        `[billing] CREDIT_PRICE_CENTS=${creditPriceCents} appears to be a legacy per-analysis price. Auto-converted to ${convertedPrice} cents per credit ($${perCreditDollars}/credit). Update CREDIT_PRICE_CENTS to the per-credit amount to remove this warning.`,
      );
      creditPriceCents = convertedPrice;
    }
  }

  const trialWasExplicit =
    rawEnv.FREE_TRIAL_CREDITS !== undefined &&
    rawEnv.FREE_TRIAL_CREDITS !== null &&
    `${rawEnv.FREE_TRIAL_CREDITS}` !== "";

  // Legacy deployments set trial count in "runs" instead of raw credits (<= ~20 runs)
  const looksLikeLegacyTrial =
    trialWasExplicit &&
    freeTrialCredits > 0 &&
    freeTrialCredits <= 20 &&
    freeTrialCredits % CREDITS_PER_ANALYSIS !== 0;

  if (looksLikeLegacyTrial) {
    const convertedTrial = freeTrialCredits * CREDITS_PER_ANALYSIS;
    console.warn(
      `[billing] FREE_TRIAL_CREDITS=${freeTrialCredits} looks like a legacy run-based config. Auto-converted to ${convertedTrial} credits so free trials stay the same length. Update FREE_TRIAL_CREDITS to ${convertedTrial} to remove this warning.`,
    );
    freeTrialCredits = convertedTrial;
  }

  return {
    CREDIT_PRICE_CENTS: creditPriceCents,
    FREE_TRIAL_CREDITS: freeTrialCredits,
  };
}

/**
 * Get the Cloudflare environment (with fallback for tests)
 */
function getCloudflareEnv(): Env {
  return getRuntimeEnv();
}

/**
 * Validated server environment variables
 */
export const env = (() => {
  const cloudflareEnv = getCloudflareEnv();
  const parsed = serverEnvSchema.safeParse(cloudflareEnv);

  if (parsed.success === false) {
    console.error(
      "❌ Invalid environment variables:",
      parsed.error.flatten().fieldErrors,
    );
    throw new Error("Invalid environment variables");
  }

  const base = parsed.data.APP_BASE_URL ?? parsed.data.BETTER_AUTH_URL;
  const normalizedBilling = normalizeBillingConfig(
    parsed.data,
    cloudflareEnv as unknown as Record<string, unknown>,
  );
  const validatedData = Object.freeze({
    ...parsed.data,
    ...normalizedBilling,
    APP_BASE_URL: base,
    GOOGLE_CLIENT_ID: normalizeProviderCredential(
      parsed.data.GOOGLE_CLIENT_ID,
      parsed.data.ENVIRONMENT,
    ),
    GOOGLE_CLIENT_SECRET: normalizeProviderCredential(
      parsed.data.GOOGLE_CLIENT_SECRET,
      parsed.data.ENVIRONMENT,
    ),
    GEMINI_API_KEY: normalizeProviderCredential(
      parsed.data.GEMINI_API_KEY,
      parsed.data.ENVIRONMENT,
    ),
  } as const);

  // Only log in development for better production security
  if (validatedData.ENVIRONMENT === "development") {
    console.log(`✅ Environment: ${validatedData.ENVIRONMENT}`);
  }

  return validatedData;
})();

// Environment convenience exports
export const isDevelopment = env.ENVIRONMENT === "development";
export const isProduction = env.ENVIRONMENT === "production";
export const isSecureDeployment = !isDevelopment;

/**
 * Returns a subset of environment variables that are safe to expose to the client.
 * SECURITY WARNING: Be careful what you expose here - never include API keys,
 * secrets, or sensitive information as these will be visible in the browser.
 */
export function getPublicEnv() {
  return {
    CREDIT_PRICE_CENTS: env.CREDIT_PRICE_CENTS,
    FREE_TRIAL_CREDITS: env.FREE_TRIAL_CREDITS,
    STRIPE_PUBLISHABLE_KEY: env.STRIPE_PUBLISHABLE_KEY,
    GOOGLE_OAUTH_ENABLED: Boolean(
      env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET,
    ),
  };
}

export type PublicEnv = ReturnType<typeof getPublicEnv>;

// Global types for environment access
declare global {
  // Type for the validated server environment
  type ValidatedServerEnv = z.infer<typeof serverEnvSchema>;

  // Type for the public env available globally (server/client)
  var ENV: PublicEnv;
  interface Window {
    ENV: PublicEnv;
  }
}
