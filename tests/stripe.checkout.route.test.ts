import { beforeEach, expect, it, vi } from "vitest";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { action } from "~/routes/api/stripe.checkout";

vi.mock("~/lib/env.server", () => ({ env: {} }));
const checkout = vi.hoisted(() => vi.fn());
vi.mock("~/lib/services/stripe.server", () => ({
  isStripeConfigured: () => true,
  createCheckoutSession: checkout,
}));
vi.mock("~/middlewares/auth-guard", () => ({
  requireUser: async () => ({
    user: { id: "test", name: "Test", email: "test@example.com" },
  }),
}));
vi.mock("~/lib/i18n/server", () => ({
  resolveRequestLanguage: async () => ({ language: "en" }),
}));
beforeEach(() => checkout.mockReset());
it.each([null, [], 0, "credits"])(
  "rejects a non-object checkout body %j",
  async (body) => {
    const result = await action({
      request: new Request("https://test.local/api/stripe/checkout", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    } as never);
    expect(result.init?.status).toBe(400);
    expect(checkout).not.toHaveBeenCalled();
  },
);
it("creates a checkout for a valid purchase quantity", async () => {
  checkout.mockResolvedValue({
    sessionId: "session",
    url: "https://checkout.example.com",
  });
  const result = await action({
    request: new Request("https://test.local/api/stripe/checkout", {
      method: "POST",
      body: JSON.stringify({ credits: CREDITS_PER_ANALYSIS }),
    }),
  } as never);
  expect(result.data).toMatchObject({ sessionId: "session" });
  expect(checkout).toHaveBeenCalledOnce();
});
