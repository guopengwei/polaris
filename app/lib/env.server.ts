import { type Env, getRuntimeEnv } from "@workers/shared/bindings";
import type { z } from "zod/v3";
import { billingConfigFields } from "~/lib/config/billing";
import { appEnvironmentFields } from "~/lib/config/env-schema.generated";
import { createLogger } from "~/lib/observability/logger";
import { normalizeProviderCredential } from "~/lib/provider-credentials";

const logger = /* @__PURE__ */ createLogger("env");

const serverEnvSchema = appEnvironmentFields
  .extend(billingConfigFields.shape)
  .superRefine((values, context) => {
    if (values.ENVIRONMENT !== "staging" && !values.GEMINI_API_KEY) {
      context.addIssue({
        code: "custom",
        message: "GEMINI_API_KEY is required outside staging",
        path: ["GEMINI_API_KEY"],
      });
    }
  });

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
    logger.error("Invalid environment variables", {
      fields: Object.keys(parsed.error.flatten().fieldErrors),
    });
    throw new Error("Invalid environment variables");
  }

  const base = parsed.data.APP_BASE_URL ?? parsed.data.BETTER_AUTH_URL;
  const validatedData = Object.freeze({
    ...parsed.data,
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
    logger.info("Development environment initialized");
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
