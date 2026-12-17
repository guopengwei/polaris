import { randomUUID } from "node:crypto";
import type { Env } from "@workers/shared/bindings";
import { and, eq } from "drizzle-orm";
import Stripe from "stripe";
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import {
  creditBalances,
  creditTransactions,
  stripeCheckoutSessions,
  user,
} from "~/lib/database/schema";

import "./mocks/cloudflare-workers";
import { createTestContext } from "./utils/test-env";

const stripeServiceMocks = vi.hoisted(() => ({
  isStripeConfigured: vi.fn(),
  verifyWebhookSignature: vi.fn(),
}));

vi.mock("~/lib/services/stripe.server", async () => {
  const actual = await vi.importActual<
    typeof import("~/lib/services/stripe.server")
  >("~/lib/services/stripe.server");

  return {
    ...actual,
    isStripeConfigured: stripeServiceMocks.isStripeConfigured,
    verifyWebhookSignature: stripeServiceMocks.verifyWebhookSignature,
  };
});

describe("stripe checkout fulfillment", () => {
  let context: Awaited<ReturnType<typeof createTestContext>>;
  const runtime = globalThis as typeof globalThis & {
    __CLOUDFLARE_ENV__?: Env;
  };

  beforeAll(async () => {
    context = await createTestContext({ seed: false });
  });

  afterAll(() => {
    context?.dispose();
    delete runtime.__CLOUDFLARE_ENV__;
  });

  beforeEach(() => {
    runtime.__CLOUDFLARE_ENV__ = {
      ...context.env,
      STRIPE_SECRET_KEY: "sk_test_123",
      STRIPE_WEBHOOK_SECRET: "whsec_test_123",
      CREDIT_PRICE_CENTS: "100",
    } as unknown as Env;
    stripeServiceMocks.isStripeConfigured.mockReturnValue(true);
    stripeServiceMocks.verifyWebhookSignature.mockReset();
    vi.resetModules();
  });

  it("grants credits only once when the same completed session is processed twice", async () => {
    const userId = randomUUID();
    const sessionId = "cs_test_1";
    await seedPendingCheckoutSession({
      userId,
      sessionId,
      creditsPurchased: 50,
    });

    const payload = JSON.stringify(
      createCompletedEvent({
        sessionId,
        userId,
        credits: "50",
        paymentIntentId: "pi_test_1",
      }),
    );
    const actual = await vi.importActual<
      typeof import("~/lib/services/stripe.server")
    >("~/lib/services/stripe.server");
    stripeServiceMocks.verifyWebhookSignature.mockImplementation(
      actual.verifyWebhookSignature,
    );
    const signature = await new Stripe(
      "sk_test_123",
    ).webhooks.generateTestHeaderStringAsync({
      payload,
      secret: "whsec_test_123",
      cryptoProvider: Stripe.createSubtleCryptoProvider(),
    });
    const { action } = await import("~/routes/api/stripe.webhook");
    const request = () =>
      new Request("https://polaris.test/api/stripe/webhook", {
        method: "POST",
        headers: { "stripe-signature": signature },
        body: payload,
      });
    expect((await action({ request: request() } as never)).status).toBe(200);
    expect((await action({ request: request() } as never)).status).toBe(200);

    expect(await getBalance(userId)).toBe(50);
    expect(await countPurchaseTransactions(userId, sessionId)).toBe(1);
    expect(await getCheckoutStatus(sessionId)).toBe("completed");
  });

  it("uses the persisted checkout session credits as the source of truth", async () => {
    const userId = randomUUID();
    const sessionId = "cs_test_credits_source";
    await seedPendingCheckoutSession({
      userId,
      sessionId,
      creditsPurchased: 40,
    });

    stripeServiceMocks.verifyWebhookSignature.mockReturnValue(
      createCompletedEvent({
        sessionId,
        userId: "unexpected-user",
        credits: "400",
        paymentIntentId: "pi_test_source",
      }),
    );

    const { action } = await import("~/routes/api/stripe.webhook");
    const response = await action({ request: createWebhookRequest() } as never);

    expect(response.status).toBe(200);
    expect(await getBalance(userId)).toBe(40);
    expect(await countPurchaseTransactions(userId, sessionId)).toBe(1);
  });

  it("repairs checkout completion after the purchase ledger is persisted", async () => {
    const userId = randomUUID();
    const sessionId = "cs_test_2";
    await seedPendingCheckoutSession({
      userId,
      sessionId,
      creditsPurchased: 25,
    });

    const { fulfillCheckoutSessionPurchase } = await import(
      "~/lib/services/stripe.server"
    );

    await context.env.DB.exec(`
      create trigger stripe_checkout_completion_fail
      before update of status on stripe_checkout_sessions
      when new.status = 'completed'
      begin
        select raise(abort, 'db-write-failed');
      end;
    `);

    try {
      await expect(
        fulfillCheckoutSessionPurchase({
          sessionId,
          paymentIntentId: "pi_test_2",
        }),
      ).rejects.toThrow();
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists stripe_checkout_completion_fail",
      );
    }

    expect(await getBalance(userId)).toBe(25);
    expect(await countPurchaseTransactions(userId, sessionId)).toBe(1);
    expect(await getCheckoutStatus(sessionId)).toBe("pending");

    await fulfillCheckoutSessionPurchase({
      sessionId,
      paymentIntentId: "pi_test_2",
    });
    expect(await getBalance(userId)).toBe(25);
    expect(await countPurchaseTransactions(userId, sessionId)).toBe(1);
    expect(await getCheckoutStatus(sessionId)).toBe("completed");
  });

  function createWebhookRequest() {
    return new Request("https://polaris.test/api/stripe/webhook", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "stripe-signature": "sig_test",
      },
      body: JSON.stringify({ id: "evt_test" }),
    });
  }

  function createCompletedEvent(input: {
    sessionId: string;
    userId: string;
    credits: string;
    paymentIntentId: string;
  }) {
    return {
      id: `evt_${input.sessionId}`,
      object: "event",
      api_version: "2025-01-27.acacia",
      created: 1,
      data: {
        object: {
          id: input.sessionId,
          object: "checkout.session",
          metadata: {
            userId: input.userId,
            credits: input.credits,
          },
          payment_intent: input.paymentIntentId,
        },
      },
      livemode: false,
      pending_webhooks: 0,
      request: { id: null, idempotency_key: null },
      type: "checkout.session.completed",
    };
  }

  async function seedPendingCheckoutSession(input: {
    userId: string;
    sessionId: string;
    creditsPurchased: number;
  }) {
    const now = new Date();
    await context.db.insert(user).values({
      id: input.userId,
      name: "Stripe Test User",
      email: `${input.userId}@example.com`,
      emailVerified: true,
      image: null,
      role: "patient",
      preferredLanguage: "en",
      isProxy: false,
      proxyOwnerId: null,
      banned: false,
      banReason: null,
      banExpires: null,
      createdAt: now,
      updatedAt: now,
    });

    await context.db.insert(stripeCheckoutSessions).values({
      id: input.sessionId,
      userId: input.userId,
      stripeCustomerId: null,
      status: "pending",
      creditsPurchased: input.creditsPurchased,
      amountCents: input.creditsPurchased * 100,
      currency: "usd",
      paymentIntentId: null,
      metadata: null,
      expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  async function getBalance(userId: string) {
    const record = await context.db.query.creditBalances.findFirst({
      where: eq(creditBalances.userId, userId),
    });
    return record?.balance ?? 0;
  }

  async function countPurchaseTransactions(userId: string, sessionId: string) {
    const rows = await context.db
      .select({ id: creditTransactions.id })
      .from(creditTransactions)
      .where(
        and(
          eq(creditTransactions.userId, userId),
          eq(creditTransactions.stripeSessionId, sessionId),
          eq(creditTransactions.type, "purchase"),
        ),
      );
    return rows.length;
  }

  async function getCheckoutStatus(sessionId: string) {
    const record = await context.db.query.stripeCheckoutSessions.findFirst({
      where: eq(stripeCheckoutSessions.id, sessionId),
    });
    return record?.status ?? null;
  }
});
