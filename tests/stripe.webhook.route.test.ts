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
  integrationDeadLetters,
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
        amountCents: 4000,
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

    const { fulfillCheckoutSessionPurchase, markCheckoutSessionExpired } =
      await import("~/lib/services/stripe.server");

    const verified = createCompletedEvent({
      sessionId,
      userId,
      credits: "25",
      paymentIntentId: "pi_test_2",
    }).data.object;
    await context.env.DB.exec(`
      create trigger stripe_checkout_completion_fail
      before update of status on stripe_checkout_sessions
      when new.status = 'completed'
      begin
        select raise(abort, 'db-write-failed');
      end;
    `);

    try {
      await expect(fulfillCheckoutSessionPurchase(verified)).rejects.toThrow();
    } finally {
      await context.env.DB.exec(
        "drop trigger if exists stripe_checkout_completion_fail",
      );
    }

    expect(await getBalance(userId)).toBe(25);
    expect(await countPurchaseTransactions(userId, sessionId)).toBe(1);
    expect(await getCheckoutStatus(sessionId)).toBe("pending");
    await markCheckoutSessionExpired(sessionId);
    expect(await getCheckoutStatus(sessionId)).toBe("pending");

    await fulfillCheckoutSessionPurchase(verified);
    expect(await getBalance(userId)).toBe(25);
    expect(await countPurchaseTransactions(userId, sessionId)).toBe(1);
    expect(await getCheckoutStatus(sessionId)).toBe("completed");
  });

  it.each([
    { payment_status: "unpaid" },
    { payment_intent: null },
    { customer: "cus_other" },
    { amount_total: 1 },
    { currency: "eur" },
  ])(
    "holds signed completion with inconsistent payment evidence: %o",
    async (patch) => {
      const userId = randomUUID();
      const sessionId = `cs_${randomUUID().replaceAll("-", "")}`;
      await seedPendingCheckoutSession({
        userId,
        sessionId,
        creditsPurchased: 5,
      });
      const event = createCompletedEvent({
        sessionId,
        userId,
        credits: "5",
        paymentIntentId: `pi_${sessionId}`,
      });
      Object.assign(event.data.object, patch);
      stripeServiceMocks.verifyWebhookSignature.mockResolvedValue(event);
      const { action } = await import("~/routes/api/stripe.webhook");
      expect(
        (await action({ request: createWebhookRequest() } as never)).status,
      ).toBe(200);
      expect(await getBalance(userId)).toBe(0);
      expect(await getCheckoutStatus(sessionId)).toBe("pending");
      expect(
        (
          await context.db.query.integrationDeadLetters.findFirst({
            where: eq(integrationDeadLetters.id, `stripe-review:${event.id}`),
          })
        )?.status,
      ).toBe("pending");
    },
  );

  it.each([
    "charge.refunded",
    "charge.dispute.created",
    "charge.dispute.closed",
    "refund.updated",
  ])("records %s once, with no automatic balance movement", async (type) => {
    const event = {
      id: `evt_${type.replaceAll(".", "_")}`,
      type,
      created: 10,
      livemode: false,
      data: {
        object: {
          id: "ch_abc",
          object: "charge",
          payment_intent: { id: "pi_abc" },
          amount_refunded: 100,
          currency: "usd",
          description: "private wording",
        },
      },
    };
    stripeServiceMocks.verifyWebhookSignature.mockResolvedValue(event);
    const { action } = await import("~/routes/api/stripe.webhook");
    for (let i = 0; i < 2; i++)
      expect(
        (await action({ request: createWebhookRequest() } as never)).status,
      ).toBe(200);
    const reviews = await context.db
      .select()
      .from(integrationDeadLetters)
      .where(eq(integrationDeadLetters.id, `stripe-review:${event.id}`));
    expect(reviews).toHaveLength(1);
    expect(reviews[0]?.payload).not.toContain("private wording");
    expect(JSON.parse(reviews[0]?.payload ?? "{}")).toMatchObject({
      type,
      paymentIntentId: "pi_abc",
      amountMinor: 100,
    });
  });

  it("does not fulfill a payment whose dispute arrived first", async () => {
    const userId = randomUUID();
    const sessionId = "cs_disputed";
    await seedPendingCheckoutSession({
      userId,
      sessionId,
      creditsPurchased: 10,
    });
    stripeServiceMocks.verifyWebhookSignature
      .mockResolvedValueOnce({
        id: "evt_early",
        type: "charge.dispute.created",
        data: { object: { id: "dp_early", payment_intent: "pi_early" } },
      })
      .mockResolvedValueOnce(
        createCompletedEvent({
          sessionId,
          userId,
          credits: "10",
          paymentIntentId: "pi_early",
        }),
      );
    const { action } = await import("~/routes/api/stripe.webhook");
    for (let i = 0; i < 2; i++)
      expect(
        (await action({ request: createWebhookRequest() } as never)).status,
      ).toBe(200);
    expect(await getBalance(userId)).toBe(0);
    expect(await getCheckoutStatus(sessionId)).toBe("pending");
  });

  it("cannot apply one intent to a second checkout and ignores late expiration", async () => {
    const userId = randomUUID();
    const second = randomUUID();
    const sessionId = "cs_first";
    await seedPendingCheckoutSession({
      userId,
      sessionId,
      creditsPurchased: 7,
    });
    await seedPendingCheckoutSession({
      userId: second,
      sessionId: "cs_other",
      creditsPurchased: 7,
    });
    const { action } = await import("~/routes/api/stripe.webhook");
    for (const id of [sessionId, "cs_other"]) {
      const event = createCompletedEvent({
        sessionId: id,
        userId,
        credits: "7",
        paymentIntentId: "pi_shared",
      });
      stripeServiceMocks.verifyWebhookSignature.mockResolvedValueOnce(event);
      expect(
        (await action({ request: createWebhookRequest() } as never)).status,
      ).toBe(200);
    }
    stripeServiceMocks.verifyWebhookSignature.mockResolvedValueOnce({
      type: "checkout.session.expired",
      data: { object: { id: sessionId } },
    });
    expect(
      (await action({ request: createWebhookRequest() } as never)).status,
    ).toBe(200);
    expect(await getBalance(userId)).toBe(7);
    expect(await getBalance(second)).toBe(0);
    expect(await getCheckoutStatus(sessionId)).toBe("completed");
  });
  it("blocks account deletion while checkout is pending and displays owned verified payment state", async () => {
    const userId = randomUUID();
    const sessionId = `cs_${randomUUID().replaceAll("-", "")}`;
    await seedPendingCheckoutSession({
      userId,
      sessionId,
      creditsPurchased: 9,
    });
    const { getOwnedCheckoutPaymentStatus } = await import(
      "~/lib/services/stripe.server"
    );
    expect(
      await getOwnedCheckoutPaymentStatus(userId, sessionId),
    ).toMatchObject({ status: "pending", credits: 9 });
    expect(
      await getOwnedCheckoutPaymentStatus(randomUUID(), sessionId),
    ).toBeNull();
    await expect(
      context.db.delete(user).where(eq(user.id, userId)),
    ).rejects.toThrow();
    const event = createCompletedEvent({
      userId,
      sessionId,
      credits: "9",
      paymentIntentId: `pi_${sessionId}`,
    });
    stripeServiceMocks.verifyWebhookSignature.mockResolvedValue(event);
    const { action } = await import("~/routes/api/stripe.webhook");
    expect(
      (await action({ request: createWebhookRequest() } as never)).status,
    ).toBe(200);
    expect(
      await getOwnedCheckoutPaymentStatus(userId, sessionId),
    ).toMatchObject({ status: "credited", credits: 9 });
    expect(await getBalance(userId)).toBe(9);
  });

  it("captures a verified payment with no local order once, without creating a wallet", async () => {
    const userId = randomUUID();
    const sessionId = `cs_${randomUUID().replaceAll("-", "")}`;
    const event = createCompletedEvent({
      userId,
      sessionId,
      credits: "9",
      paymentIntentId: `pi_${sessionId}`,
    });
    stripeServiceMocks.verifyWebhookSignature.mockResolvedValue(event);
    const { action } = await import("~/routes/api/stripe.webhook");
    for (let attempt = 0; attempt < 2; attempt += 1)
      expect(
        (await action({ request: createWebhookRequest() } as never)).status,
      ).toBe(200);
    const reviews = await context.db
      .select()
      .from(integrationDeadLetters)
      .where(eq(integrationDeadLetters.id, `stripe-review:${event.id}`));
    expect(reviews).toMatchObject([
      { status: "pending", lastError: "checkout_session_not_found" },
    ]);
    expect(reviews[0]?.payload).not.toContain(userId);
    expect(await countPurchaseTransactions(userId, sessionId)).toBe(0);
    expect(await getCheckoutStatus(sessionId)).toBeNull();
  });

  it("rejects an invalid signature before creating a review", async () => {
    const rows = await context.db.select().from(integrationDeadLetters);
    stripeServiceMocks.verifyWebhookSignature.mockRejectedValueOnce(
      new Error("invalid"),
    );
    const { action } = await import("~/routes/api/stripe.webhook");
    expect(
      (await action({ request: createWebhookRequest() } as never)).status,
    ).toBe(400);
    expect(await context.db.select().from(integrationDeadLetters)).toHaveLength(
      rows.length,
    );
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
    amountCents?: number;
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
          mode: "payment" as const,
          payment_status: "paid" as const,
          amount_total: input.amountCents ?? Number(input.credits) * 100,
          currency: "usd",
          customer: `cus_${input.sessionId}`,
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
      stripeCustomerId: `cus_${input.sessionId}`,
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
