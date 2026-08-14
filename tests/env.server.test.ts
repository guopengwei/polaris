import { beforeEach, describe, expect, it, vi } from "vitest";

const getRuntimeEnv = vi.fn();

vi.mock("@workers/shared/bindings", () => ({
  getRuntimeEnv,
}));

describe("server environment validation", () => {
  beforeEach(() => {
    vi.resetModules();
    getRuntimeEnv.mockReset();
  });

  it("accepts the isolated staging deployment environment", async () => {
    getRuntimeEnv.mockReturnValue({
      ENVIRONMENT: "staging",
      BETTER_AUTH_SECRET: "staging-auth-secret",
      BETTER_AUTH_URL: "https://polaris-app-staging.example.test",
      GOOGLE_CLIENT_ID: "staging-disabled.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: "staging-disabled-secret",
      GEMINI_API_KEY: "staging-disabled-key",
      LLM_CACHE_ENCRYPTION_KEYS:
        "1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    });

    const {
      env,
      getPublicEnv,
      isDevelopment,
      isProduction,
      isSecureDeployment,
    } = await import("~/lib/env.server");

    expect(env.ENVIRONMENT).toBe("staging");
    expect(env.GEMINI_API_KEY).toBe("");
    expect(env.GOOGLE_CLIENT_ID).toBe("");
    expect(env.GOOGLE_CLIENT_SECRET).toBe("");
    expect(getPublicEnv().GOOGLE_OAUTH_ENABLED).toBe(false);
    expect(isDevelopment).toBe(false);
    expect(isProduction).toBe(false);
    expect(isSecureDeployment).toBe(true);
  });

  it("allows a staging service worker to omit the disabled Gemini secret", async () => {
    getRuntimeEnv.mockReturnValue({
      ENVIRONMENT: "staging",
      BETTER_AUTH_SECRET: "staging-auth-secret",
      BETTER_AUTH_URL: "https://polaris-app-staging.example.test",
      GOOGLE_CLIENT_ID: "staging-disabled.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: "staging-disabled-secret",
      LLM_CACHE_ENCRYPTION_KEYS:
        "1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    });

    const { env } = await import("~/lib/env.server");

    expect(env.GEMINI_API_KEY).toBe("");
  });

  it("rejects a production environment without Gemini credentials", async () => {
    getRuntimeEnv.mockReturnValue({
      ENVIRONMENT: "production",
      BETTER_AUTH_SECRET: "production-auth-secret",
      BETTER_AUTH_URL: "https://polaris.example.test",
      GOOGLE_CLIENT_ID: "production-google-client-id",
      GOOGLE_CLIENT_SECRET: "production-google-client-secret",
      LLM_CACHE_ENCRYPTION_KEYS:
        "1:AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",
    });

    await expect(import("~/lib/env.server")).rejects.toThrow(
      "Invalid environment variables",
    );
  });
});
