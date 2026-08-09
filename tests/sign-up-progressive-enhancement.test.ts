import { beforeEach, describe, expect, it, vi } from "vitest";

const authHandler = vi.hoisted(() => vi.fn());
const resolveRequestLanguage = vi.hoisted(() => vi.fn());

vi.mock("~/lib/auth/auth.server", () => ({
  serverAuth: { handler: authHandler },
}));

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage,
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: () => ({
    auth: { errors: { unexpectedError: "Unexpected error" } },
  }),
}));

vi.mock("~/lib/validations/auth", async () => {
  const { z } = await import("zod");
  return {
    createSignUpSchema: () =>
      z.object({
        role: z.string(),
        preferredLanguage: z.string(),
        name: z.string().min(1),
        email: z.string().email(),
        password: z.string().min(8),
        agreement: z.string(),
      }),
  };
});

import { action } from "~/routes/auth/sign-up";

function signUpRequest(email = "patient@example.com") {
  const formData = new FormData();
  formData.set("role", "patient");
  formData.set("preferredLanguage", "en");
  formData.set("name", "Patient One");
  formData.set("email", email);
  formData.set("password", "safe-password");
  formData.set("agreement", "true");

  return new Request("https://polaris.test/auth/sign-up", {
    method: "POST",
    body: formData,
  });
}

describe("sign-up progressive enhancement", () => {
  beforeEach(() => {
    authHandler.mockReset();
    resolveRequestLanguage.mockReset();
    resolveRequestLanguage.mockResolvedValue({ language: "en" });
  });

  it("creates the account server-side with an allowlisted auth payload", async () => {
    authHandler.mockResolvedValue(
      new Response(null, {
        status: 200,
        headers: { "set-cookie": "session=verified; Path=/; HttpOnly" },
      }),
    );

    const response = await action({
      request: signUpRequest(),
    } as never);

    expect(response).toBeInstanceOf(Response);
    expect((response as Response).status).toBe(302);
    expect((response as Response).headers.get("location")).toBe(
      "/auth/sign-in",
    );

    const forwardedRequest = authHandler.mock.calls[0]?.[0] as Request;
    expect(await forwardedRequest.json()).toEqual({
      callbackURL: "/dashboard",
      email: "patient@example.com",
      name: "Patient One",
      password: "safe-password",
      preferredLanguage: "en",
    });
  });

  it("rejects invalid input before invoking the auth handler", async () => {
    const response = await action({
      request: signUpRequest("not-an-email"),
    } as never);

    const status =
      response instanceof Response
        ? response.status
        : ((response as { init?: { status?: number } }).init?.status ?? 0);
    expect(status).toBe(400);
    expect(authHandler).not.toHaveBeenCalled();
  });
});
