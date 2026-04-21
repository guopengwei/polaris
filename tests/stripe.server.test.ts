import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("~/lib/env.server", () => ({
  env: {
    STRIPE_SECRET_KEY: "sk_test_123",
    STRIPE_WEBHOOK_SECRET: "whsec_test_123",
    CREDIT_PRICE_CENTS: 100,
  },
}));

import { getOrCreateStripeCustomer } from "~/lib/services/stripe.server";

describe("stripe customer creation", () => {
  const findFirst = vi.fn();
  const onConflictDoNothing = vi.fn(async () => undefined);
  const values = vi.fn(() => ({
    onConflictDoNothing,
  }));
  const insert = vi.fn(() => ({
    values,
  }));

  const executor = {
    query: {
      stripeCustomers: {
        findFirst,
      },
    },
    insert,
    update: vi.fn(),
  } as const;

  const customersCreate = vi.fn();
  const stripe = {
    customers: {
      create: customersCreate,
    },
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("uses a per-user Stripe idempotency key and falls back to the persisted row after a conflict", async () => {
    findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ stripeCustomerId: "cus_existing" });
    customersCreate.mockResolvedValue({ id: "cus_existing" });

    const customerId = await getOrCreateStripeCustomer(
      "user-1",
      "user@example.com",
      "User Example",
      {
        executor: executor as never,
        stripe: stripe as never,
      },
    );

    expect(customerId).toBe("cus_existing");
    expect(customersCreate).toHaveBeenCalledWith(
      {
        email: "user@example.com",
        name: "User Example",
        metadata: { userId: "user-1" },
      },
      {
        idempotencyKey: "stripe-customer:user-1",
      },
    );
    expect(onConflictDoNothing).toHaveBeenCalledOnce();
  });

  it("returns the existing Stripe customer without creating another one", async () => {
    findFirst.mockResolvedValue({ stripeCustomerId: "cus_existing" });

    const customerId = await getOrCreateStripeCustomer(
      "user-1",
      "user@example.com",
      "User Example",
      {
        executor: executor as never,
        stripe: stripe as never,
      },
    );

    expect(customerId).toBe("cus_existing");
    expect(customersCreate).not.toHaveBeenCalled();
  });
});
