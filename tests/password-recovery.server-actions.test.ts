import { describe, expect, it, vi } from "vitest";

import { en } from "~/lib/i18n/locales/en";

const recoveryMocks = vi.hoisted(() => ({
  requestPasswordReset: vi.fn(),
  resetPassword: vi.fn(),
}));

vi.mock("~/lib/auth/password-recovery.server", () => recoveryMocks);

vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: vi.fn().mockResolvedValue({ language: "en" }),
}));

vi.mock("~/lib/i18n/dictionaries.sync.server", () => ({
  getMergedDictionary: vi.fn(() => en),
}));

describe("progressively enhanced password recovery", () => {
  it("returns durable success state after requesting a reset", async () => {
    recoveryMocks.requestPasswordReset.mockResolvedValueOnce(
      new Response(null, { status: 200 }),
    );
    const { action } = await import("~/routes/auth/forget-password");
    const request = formRequest("/auth/forget-password", {
      email: "patient@example.com",
    });

    const result = (await action({
      request,
      params: {},
      context: {},
    } as never)) as { data: { success: boolean } };

    expect(result.data.success).toBe(true);
    expect(recoveryMocks.requestPasswordReset).toHaveBeenCalledWith({
      request,
      email: "patient@example.com",
    });
  });

  it("does not expose provider errors from reset-link requests", async () => {
    recoveryMocks.requestPasswordReset.mockResolvedValueOnce(
      new Response("Unknown account: provider detail", { status: 500 }),
    );
    const { action } = await import("~/routes/auth/forget-password");

    const result = await action({
      request: formRequest("/auth/forget-password", {
        email: "patient@example.com",
      }),
      params: {},
      context: {},
    } as never);

    expect(JSON.stringify(result)).toContain(en.auth.errors.unexpectedError);
    expect(JSON.stringify(result)).not.toContain("Unknown account");
  });

  it("redirects a successful password reset to durable confirmation", async () => {
    recoveryMocks.resetPassword.mockResolvedValueOnce(
      new Response(null, { status: 200 }),
    );
    const { action } = await import("~/routes/auth/reset-password");
    const request = formRequest("/auth/reset-password", {
      token: "reset-token",
      newPassword: "new-password-123",
      confirmPassword: "new-password-123",
    });

    const result = await action({ request, params: {}, context: {} } as never);

    expect(result).toBeInstanceOf(Response);
    expect((result as Response).headers.get("location")).toBe(
      "/auth/sign-in?passwordReset=true",
    );
    expect(recoveryMocks.resetPassword).toHaveBeenCalledWith({
      request,
      newPassword: "new-password-123",
      token: "reset-token",
    });
  });
});

function formRequest(path: string, values: Record<string, string>) {
  return new Request(`https://polaris.test${path}`, {
    method: "POST",
    body: new URLSearchParams(values),
  });
}
