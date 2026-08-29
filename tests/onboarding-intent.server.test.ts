import type { Env } from "@workers/shared/bindings";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  onboardingIntentRole,
  readOnboardingIntent,
  serializeOnboardingIntent,
} from "~/lib/auth/onboarding-intent.server";

describe("onboarding intent", () => {
  beforeAll(() => {
    (
      globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env }
    ).__CLOUDFLARE_ENV__ = {
      BETTER_AUTH_SECRET: "integration-test-secret-32chars!!",
      ENVIRONMENT: "development",
    } as unknown as Env;
  });
  afterAll(() => {
    delete (globalThis as typeof globalThis & { __CLOUDFLARE_ENV__?: Env })
      .__CLOUDFLARE_ENV__;
  });
  it("round trips a signed short-lived role hint", async () => {
    const serialized = await serializeOnboardingIntent("caregiver");
    expect(serialized).toContain("HttpOnly");
    expect(serialized).toContain("Max-Age=1800");
    const request = new Request("https://polaris.test/auth/complete-profile", {
      headers: { cookie: serialized.split(";", 1)[0] ?? "" },
    });
    await expect(readOnboardingIntent(request)).resolves.toBe("caregiver");
  });

  it("preselects but does not invent a clinician account role", () => {
    expect(onboardingIntentRole("patient")).toBe("patient");
    expect(onboardingIntentRole("caregiver")).toBe("caregiver_support");
    expect(onboardingIntentRole("clinician")).toBe("caregiver_support");
  });
});
