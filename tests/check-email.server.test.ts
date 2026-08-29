import type { Env } from "@workers/shared/bindings";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  clearCheckEmail,
  maskEmail,
  readCheckEmail,
  serializeCheckEmail,
} from "~/lib/auth/check-email.server";

describe("check-email state", () => {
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
  it("stores email in a signed HttpOnly short-lived cookie", async () => {
    const serialized = await serializeCheckEmail("person@example.com");
    expect(serialized).toContain("HttpOnly");
    expect(serialized).toContain("Max-Age=900");
    expect(serialized).not.toContain("person@example.com");

    const request = new Request("https://polaris.test/auth/check-email", {
      headers: { cookie: serialized.split(";", 1)[0] ?? "" },
    });
    await expect(readCheckEmail(request)).resolves.toBe("person@example.com");
  });

  it("masks the local part and supports explicit cleanup", async () => {
    expect(maskEmail("person@example.com")).toBe("pe••••@example.com");
    expect(await clearCheckEmail()).toContain("Max-Age=0");
  });
});
