import { describe, expect, it } from "vitest";

import {
  buildSecretPayload,
  createBootstrapState,
  STAGING_DISABLED_PROVIDER_SECRETS,
  STAGING_SECRET_ASSIGNMENTS,
} from "../scripts/staging/bootstrap-secrets.mjs";

describe("staging secret bootstrap", () => {
  it("keeps Gemini enabled while fallback and billing secrets stay disabled", () => {
    const state = createBootstrapState((size) => Buffer.alloc(size, 7));

    expect(state.secrets.BETTER_AUTH_SECRET).toHaveLength(64);
    expect(state.secrets.LLM_CACHE_ENCRYPTION_KEYS).toMatch(
      /^1:[A-Za-z0-9+/]{43}=$/u,
    );
    expect(state.secrets).not.toHaveProperty("GEMINI_API_KEY");
    expect(state.secrets.GOOGLE_CLIENT_ID).toBe(
      "staging-disabled.apps.googleusercontent.com",
    );
    expect(state.qaPassword).toMatch(/^Polaris-QA-/u);
    expect(state.qaPassword.length).toBeLessThanOrEqual(32);

    const assignedNames = new Set(
      Object.values(STAGING_SECRET_ASSIGNMENTS).flat(),
    );
    expect(assignedNames.has("STRIPE_SECRET_KEY")).toBe(false);
    expect(assignedNames.has("STRIPE_WEBHOOK_SECRET")).toBe(false);
    expect(assignedNames.has("PAYMENT_PROVIDER_API_KEY")).toBe(false);
    const assignments = STAGING_SECRET_ASSIGNMENTS as Record<
      string,
      readonly string[]
    >;
    for (const [config, secretNames] of Object.entries(
      STAGING_DISABLED_PROVIDER_SECRETS,
    )) {
      expect(secretNames).toEqual(["OPENAI_API_KEY"]);
      expect(assignments[config]).not.toContain("OPENAI_API_KEY");
    }
    expect(Object.keys(STAGING_DISABLED_PROVIDER_SECRETS).sort()).toEqual(
      Object.keys(STAGING_SECRET_ASSIGNMENTS).sort(),
    );
    expect(STAGING_SECRET_ASSIGNMENTS["wrangler.ai.jsonc"]).toContain(
      "API_AUTH_TOKEN",
    );
  });

  it("only exposes secrets assigned to the selected worker", () => {
    const state = createBootstrapState((size) => Buffer.alloc(size, 9));
    const payload = buildSecretPayload("wrangler.gemini-proxy.jsonc", state);

    expect(Object.keys(payload).sort()).toEqual(["PROXY_API_TOKEN"]);
    expect(payload).not.toHaveProperty("BETTER_AUTH_SECRET");
  });
});
