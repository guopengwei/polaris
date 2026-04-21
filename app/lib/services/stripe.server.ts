import { and, eq, sql } from "drizzle-orm";
import Stripe from "stripe";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  creditBalances,
  creditTransactions,
  stripeCheckoutSessions,
  stripeCustomers,
} from "~/lib/database/schema";
import { env } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";

let stripeClient: Stripe | null = null;

type StripeExecutor = Pick<typeof db, "query" | "insert" | "update">;

type MarkCheckoutCompletedArgs = {
  sessionId: string;
  paymentIntentId?: string;
  now: Date;
};

export type FulfillCheckoutSessionPurchaseOptions = {
  now?: Date;
  markCompleted?: (
    executor: StripeExecutor,
    args: MarkCheckoutCompletedArgs,
  ) => Promise<void>;
};

type StripeCustomerClient = {
  customers: Pick<Stripe["customers"], "create">;
};

type GetOrCreateStripeCustomerOptions = {
  executor?: StripeExecutor;
  stripe?: StripeCustomerClient;
};

/**
 * Get the Stripe client instance (singleton)
 */
export function getStripeClient(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error("STRIPE_SECRET_KEY is not configured");
  }

  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY, {
      typescript: true,
    });
  }

  return stripeClient;
}

/**
 * Check if Stripe is configured and available
 */
export function isStripeConfigured(): boolean {
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}

/**
 * Get or create a Stripe customer for a user
 */
export async function getOrCreateStripeCustomer(
  userId: string,
  email: string,
  name?: string,
  options: GetOrCreateStripeCustomerOptions = {},
): Promise<string> {
  const executor = options.executor ?? db;
  const existingCustomer = await executor.query.stripeCustomers.findFirst({
    where: eq(stripeCustomers.userId, userId),
  });

  if (existingCustomer) {
    return existingCustomer.stripeCustomerId;
  }

  const stripe = options.stripe ?? getStripeClient();
  const customer = await stripe.customers.create(
    {
      email,
      name: name || undefined,
      metadata: {
        userId,
      },
    },
    {
      idempotencyKey: `stripe-customer:${userId}`,
    },
  );

  const now = new Date();
  await executor
    .insert(stripeCustomers)
    .values({
      id: crypto.randomUUID(),
      userId,
      stripeCustomerId: customer.id,
      email,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();

  const persistedCustomer = await executor.query.stripeCustomers.findFirst({
    where: eq(stripeCustomers.userId, userId),
  });
  if (!persistedCustomer) {
    throw new Error(`stripe_customer_persist_failed:${userId}`);
  }

  return persistedCustomer.stripeCustomerId;
}

/**
 * Get a Stripe customer ID for a user (returns null if not found)
 */
export async function getStripeCustomerId(
  userId: string,
): Promise<string | null> {
  const customer = await db.query.stripeCustomers.findFirst({
    where: eq(stripeCustomers.userId, userId),
  });

  return customer?.stripeCustomerId ?? null;
}

export type CreateCheckoutSessionOptions = {
  userId: string;
  email: string;
  name?: string;
  credits: number;
  language?: LanguageCode;
  successUrl: string;
  cancelUrl: string;
};

export type CheckoutSessionResult = {
  sessionId: string;
  url: string;
};

/**
 * Create a Stripe Checkout Session for purchasing credits
 */
export async function createCheckoutSession(
  options: CreateCheckoutSessionOptions,
): Promise<CheckoutSessionResult> {
  const { userId, email, name, credits, successUrl, cancelUrl, language } =
    options;

  if (credits < 1) {
    throw new Error("Must purchase at least 1 credit");
  }

  const stripe = getStripeClient();
  const customerId = await getOrCreateStripeCustomer(userId, email, name);

  const uiCopy = getMergedDictionary(language ?? "en");
  const stripeProductT = uiCopy.dashboard.billing.stripeProduct;
  const productDescription = formatTranslation(
    stripeProductT.descriptionTemplate,
    {
      creditsPerAnalysis: CREDITS_PER_ANALYSIS,
    },
  );

  const unitPriceCents = env.CREDIT_PRICE_CENTS;
  const totalAmountCents = credits * unitPriceCents;

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "usd",
          ...(env.STRIPE_PRODUCT_ID
            ? { product: env.STRIPE_PRODUCT_ID }
            : {
                product_data: {
                  name: stripeProductT.name,
                  description: productDescription,
                },
              }),
          unit_amount: unitPriceCents,
        },
        quantity: credits,
      },
    ],
    success_url: successUrl,
    cancel_url: cancelUrl,
    metadata: {
      userId,
      credits: credits.toString(),
    },
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60,
  });

  if (!session.url) {
    throw new Error("Failed to create checkout session URL");
  }

  const now = new Date();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

  await db.insert(stripeCheckoutSessions).values({
    id: session.id,
    userId,
    stripeCustomerId: customerId,
    status: "pending",
    creditsPurchased: credits,
    amountCents: totalAmountCents,
    currency: "usd",
    expiresAt,
    createdAt: now,
    updatedAt: now,
  });

  return {
    sessionId: session.id,
    url: session.url,
  };
}

/**
 * Verify a Stripe webhook signature and return the event
 */
export function verifyWebhookSignature(
  payload: string,
  signature: string,
): Stripe.Event {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
  }

  const stripe = getStripeClient();
  return stripe.webhooks.constructEvent(
    payload,
    signature,
    env.STRIPE_WEBHOOK_SECRET,
  );
}

async function ensureCreditBalanceRecord(
  executor: StripeExecutor,
  userId: string,
  now: Date,
) {
  const existing = await executor.query.creditBalances.findFirst({
    where: eq(creditBalances.userId, userId),
  });

  if (existing) {
    return existing;
  }

  await executor.insert(creditBalances).values({
    userId,
    balance: 0,
    reservedBalance: 0,
    lifetimePurchased: 0,
    lifetimeUsed: 0,
    freeTrialUsed: 0,
    createdAt: now,
    updatedAt: now,
  });

  const created = await executor.query.creditBalances.findFirst({
    where: eq(creditBalances.userId, userId),
  });

  if (!created) {
    throw new Error("credit_balance_create_failed");
  }

  return created;
}

export async function markCheckoutSessionCompletedRecord(
  executor: StripeExecutor,
  { sessionId, paymentIntentId, now }: MarkCheckoutCompletedArgs,
): Promise<void> {
  await executor
    .update(stripeCheckoutSessions)
    .set({
      status: "completed",
      paymentIntentId: paymentIntentId ?? null,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(stripeCheckoutSessions.id, sessionId));
}

export async function fulfillCheckoutSessionPurchase(
  args: {
    sessionId: string;
    paymentIntentId?: string;
    userId?: string;
    credits?: number;
  },
  options: FulfillCheckoutSessionPurchaseOptions = {},
): Promise<void> {
  const now = options.now ?? new Date();
  const markCompleted =
    options.markCompleted ?? markCheckoutSessionCompletedRecord;

  await db.transaction(async (tx) => {
    const session = await tx.query.stripeCheckoutSessions.findFirst({
      where: eq(stripeCheckoutSessions.id, args.sessionId),
    });

    if (!session) {
      throw new Error(`checkout_session_not_found:${args.sessionId}`);
    }

    if (args.userId && session.userId !== args.userId) {
      throw new Error("checkout_session_user_mismatch");
    }

    if (
      typeof args.credits === "number" &&
      session.creditsPurchased !== args.credits
    ) {
      throw new Error("checkout_session_credit_mismatch");
    }

    if (session.status === "completed") {
      return;
    }

    const userId = session.userId;
    const creditsPurchased = session.creditsPurchased;

    const existingPurchase = await tx.query.creditTransactions.findFirst({
      where: and(
        eq(creditTransactions.userId, userId),
        eq(creditTransactions.stripeSessionId, args.sessionId),
        eq(creditTransactions.type, "purchase"),
      ),
    });

    if (existingPurchase) {
      await markCompleted(tx, {
        sessionId: args.sessionId,
        paymentIntentId: args.paymentIntentId,
        now,
      });
      return;
    }

    await ensureCreditBalanceRecord(tx, userId, now);

    const updatedBalances = await tx
      .update(creditBalances)
      .set({
        balance: sql`${creditBalances.balance} + ${creditsPurchased}`,
        lifetimePurchased: sql`${creditBalances.lifetimePurchased} + ${creditsPurchased}`,
        updatedAt: now,
      })
      .where(eq(creditBalances.userId, userId))
      .returning({ balance: creditBalances.balance });

    const updatedBalance = updatedBalances[0];
    if (!updatedBalance) {
      throw new Error("credit_balance_update_failed");
    }

    await tx.insert(creditTransactions).values({
      id: crypto.randomUUID(),
      userId,
      type: "purchase",
      amount: creditsPurchased,
      balanceAfter: updatedBalance.balance,
      stripeSessionId: args.sessionId,
      stripePaymentIntentId: args.paymentIntentId ?? null,
      description: `Purchased ${creditsPurchased} credit${creditsPurchased > 1 ? "s" : ""}`,
      createdAt: now,
    });

    await markCompleted(tx, {
      sessionId: args.sessionId,
      paymentIntentId: args.paymentIntentId,
      now,
    });
  });
}

/**
 * Mark a checkout session as completed
 */
export async function markCheckoutSessionCompleted(
  sessionId: string,
  paymentIntentId?: string,
): Promise<void> {
  await markCheckoutSessionCompletedRecord(db, {
    sessionId,
    paymentIntentId,
    now: new Date(),
  });
}

/**
 * Mark a checkout session as expired
 */
export async function markCheckoutSessionExpired(
  sessionId: string,
): Promise<void> {
  const now = new Date();
  await db
    .update(stripeCheckoutSessions)
    .set({
      status: "expired",
      updatedAt: now,
    })
    .where(eq(stripeCheckoutSessions.id, sessionId));
}

/**
 * Get a checkout session by ID
 */
export async function getCheckoutSession(sessionId: string) {
  return db.query.stripeCheckoutSessions.findFirst({
    where: eq(stripeCheckoutSessions.id, sessionId),
  });
}
