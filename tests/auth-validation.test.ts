import { describe, expect, it } from "vitest";

import { en } from "~/lib/i18n/locales/en";
import { createSignUpSchema } from "~/lib/validations/auth";

describe("auth validation", () => {
  it("accepts signup account details without a pre-verification role", () => {
    const result = createSignUpSchema(en).safeParse({
      email: "patient@example.com",
      password: "correct-horse-battery-staple",
      name: "Example Patient",
      preferredLanguage: "en",
      agreement: true,
    });

    expect(result.success).toBe(true);
  });
});
