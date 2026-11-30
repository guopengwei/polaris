import { expect, it, vi } from "vitest";
import { appEnvironmentFields } from "~/lib/config/env-schema.generated";

const raw = {
  BETTER_AUTH_SECRET: "secret",
  BETTER_AUTH_URL: "http://localhost",
  GOOGLE_CLIENT_ID: "id",
  GOOGLE_CLIENT_SECRET: "secret",
  LLM_CACHE_ENCRYPTION_KEYS: "key",
  GEMINI_API_KEY: "key",
};
it("preserves field errors, coercion, list splitting and unmodified string gates", () => {
  const values = appEnvironmentFields.parse({
    ...raw,
    ADMIN_USER_IDS: "a, b ,",
    SESSION_FRESH_AGE_SECONDS: "0",
    GENAI_PROVIDER_MODE: "openai",
    PATIENT_ASSISTANT_AI_RELEASE_APPROVED: " TRUE ",
  });
  expect(values).toMatchObject({
    ADMIN_USER_IDS: ["a", "b", ""],
    SESSION_FRESH_AGE_SECONDS: 0,
    SESSION_MAX_AGE_SECONDS: 1209600,
    GENAI_PROVIDER_MODE: "openai",
    PATIENT_ASSISTANT_AI_RELEASE_APPROVED: " TRUE ",
  });
  for (const invalid of [
    { GOOGLE_CLIENT_ID: "" },
    { BETTER_AUTH_SECRET: undefined },
    { SESSION_MAX_AGE_SECONDS: "0" },
    { GENAI_PROVIDER_MODE: "other" },
    { APP_BASE_URL: "broken" },
  ]) {
    const parsed = appEnvironmentFields.safeParse({ ...raw, ...invalid });
    expect(parsed.error?.issues.map(({ path }) => path[0])).toEqual(
      Object.keys(invalid),
    );
  }
});
it.each([
  ["899", "0", 899, 0],
  ["900", "2", 900, 2],
  ["901", "9", 901, 9],
])(
  "preserves cents per credit and literal credits for raw values %s and %s",
  async (price, trial, expectedPrice, expectedCredits) => {
    vi.resetModules();
    vi.doMock("@workers/shared/bindings", () => ({
      getRuntimeEnv: () => ({
        ...raw,
        CREDIT_PRICE_CENTS: price,
        FREE_TRIAL_CREDITS: trial,
      }),
    }));
    try {
      const { env, getPublicEnv } = await import("~/lib/env.server");
      expect(env.APP_BASE_URL).toBe(raw.BETTER_AUTH_URL);
      expect(getPublicEnv()).toEqual({
        CREDIT_PRICE_CENTS: expectedPrice,
        FREE_TRIAL_CREDITS: expectedCredits,
        GOOGLE_OAUTH_ENABLED: true,
        STRIPE_PUBLISHABLE_KEY: undefined,
      });
    } finally {
      vi.doUnmock("@workers/shared/bindings");
    }
  },
);
