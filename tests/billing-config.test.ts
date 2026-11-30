import { expect, it, vi } from "vitest";
import { parseBillingConfig } from "~/lib/config/billing";
import { createTestContext } from "./utils/test-env";

const { checkout } = vi.hoisted(() => ({
  checkout: vi.fn(async () => ({
    id: "cs_fixture",
    url: "https://example.test/checkout",
  })),
}));
vi.mock("stripe", () => ({
  default: class {
    customers = { create: async () => ({ id: "cus_fixture" }) };
    checkout = { sessions: { create: checkout } };
  },
}));

it.each([0, 1, 9, 10, 20, 200])(
  "keeps the explicit %i credit allowance",
  (value) => {
    expect(
      parseBillingConfig({
        CREDIT_PRICE_CENTS: "900",
        FREE_TRIAL_CREDITS: String(value),
      }),
    ).toEqual({ CREDIT_PRICE_CENTS: 900, FREE_TRIAL_CREDITS: value });
  },
);
it("uses manifest defaults when omitted and rejects a zero price", () => {
  expect(parseBillingConfig({})).toEqual({
    CREDIT_PRICE_CENTS: 100,
    FREE_TRIAL_CREDITS: 200,
  });
  expect(() => parseBillingConfig({ CREDIT_PRICE_CENTS: "0" })).toThrow();
});

it("uses one binding fixture for public pricing, wallet allowance and checkout amounts", async () => {
  const context = await createTestContext();
  vi.stubGlobal("__CLOUDFLARE_ENV__", {
    ...context.env,
    CREDIT_PRICE_CENTS: "901",
    FREE_TRIAL_CREDITS: "10",
    STRIPE_SECRET_KEY: "sk_test_fixture",
  });
  try {
    const { getPublicEnv } = await import("~/lib/env.server");
    const { getCreditBalance } = await import("~/lib/services/credits.server");
    const { createCheckoutSession } = await import(
      "~/lib/services/stripe.server"
    );
    const user = await context.db.query.user.findFirst();
    if (!user) throw Error("Missing test user");
    expect(getPublicEnv()).toMatchObject({
      CREDIT_PRICE_CENTS: 901,
      FREE_TRIAL_CREDITS: 10,
    });
    expect((await getCreditBalance(user.id)).freeTrialRemaining).toBe(10);
    await createCheckoutSession({
      userId: user.id,
      email: user.email,
      credits: 3,
      successUrl: "https://example.test/success",
      cancelUrl: "https://example.test/cancel",
    });
    expect(checkout).toHaveBeenCalledWith(
      expect.objectContaining({
        line_items: [
          expect.objectContaining({
            price_data: expect.objectContaining({ unit_amount: 901 }),
            quantity: 3,
          }),
        ],
      }),
    );
    expect(
      await context.db.query.stripeCheckoutSessions.findFirst(),
    ).toMatchObject({ creditsPurchased: 3, amountCents: 2703 });
  } finally {
    vi.unstubAllGlobals();
    context.dispose();
  }
});
