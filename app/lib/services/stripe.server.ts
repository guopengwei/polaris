import { and, desc, eq, isNull, or, sql } from "drizzle-orm";
import Stripe from "stripe";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
  creditTransactions,
  integrationDeadLetters,
  stripeCheckoutSessions,
  stripeCustomers,
} from "~/lib/database/schema";
import { env } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";
import { addCredits } from "./credits.server";
import { stripeObjectId } from "./stripe-reconciliation.server";

let stripeClient: Stripe | null = null;

type StripeExecutor = Pick<typeof db, "query" | "insert" | "update">;

type MarkCheckoutCompletedArgs = {
  sessionId: string;
  paymentIntentId: string;
  now: Date;
};

export type FulfillCheckoutSessionPurchaseOptions = {
  now?: Date;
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
export async function verifyWebhookSignature(
  payload: string,
  signature: string,
): Promise<Stripe.Event> {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not configured");
  }

  const stripe = getStripeClient();
  return stripe.webhooks.constructEventAsync(
    payload,
    signature,
    env.STRIPE_WEBHOOK_SECRET,
    undefined,
    Stripe.createSubtleCryptoProvider(),
  );
}

async function markCheckoutSessionCompletedRecord(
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
    .where(
      and(
        eq(stripeCheckoutSessions.id, sessionId),
        eq(stripeCheckoutSessions.status, "pending"),
        or(
          isNull(stripeCheckoutSessions.paymentIntentId),
          eq(stripeCheckoutSessions.paymentIntentId, paymentIntentId),
        ),
      ),
    );
}

/** Called only with a signature-verified Checkout Session. */
export async function fulfillCheckoutSessionPurchase(
  checkout: Pick<
    Stripe.Checkout.Session,
    | "id"
    | "mode"
    | "payment_status"
    | "customer"
    | "payment_intent"
    | "amount_total"
    | "currency"
  >,
  options: FulfillCheckoutSessionPurchaseOptions = {},
): Promise<{ manualReview: string } | null> {
  const now = options.now ?? new Date();
  const sessionId = checkout.id;
  const paymentIntentId = stripeObjectId(checkout.payment_intent);
  const customerId = stripeObjectId(checkout.customer);
  if (
    checkout.mode !== "payment" ||
    checkout.payment_status !== "paid" ||
    !stripeObjectId(sessionId)?.startsWith("cs_") ||
    !paymentIntentId?.startsWith("pi_") ||
    !customerId?.startsWith("cus_")
  ) {
    return { manualReview: "checkout_payment_unverified" };
  }
  const readCheckout = () =>
    db.query.stripeCheckoutSessions.findFirst({
      where: eq(stripeCheckoutSessions.id, sessionId),
    });
  let session = await readCheckout();
  if (!session) {
    // Allow the local order write to become visible. If it never arrives,
    // acknowledge only after the signed event enters durable manual review.
    await new Promise<void>((resolve) => setTimeout(resolve, 100));
    session = await readCheckout();
  }
  if (!session) return { manualReview: "checkout_session_not_found" };
  if (
    session.stripeCustomerId !== customerId ||
    session.amountCents !== checkout.amount_total ||
    session.currency !== checkout.currency ||
    !Number.isSafeInteger(session.creditsPurchased) ||
    session.creditsPurchased <= 0 ||
    session.amountCents <= 0 ||
    (session.paymentIntentId !== null &&
      session.paymentIntentId !== paymentIntentId) ||
    !["pending", "completed"].includes(session.status)
  ) {
    return { manualReview: "checkout_identity_conflict" };
  }
  // Trust the persisted wallet owner and quantity, never arbitrary metadata.
  const purchase = () =>
    db.query.creditTransactions.findFirst({
      where: eq(creditTransactions.stripeSessionId, sessionId),
    });
  let evidence = await purchase();
  if (!evidence && session.status === "pending") {
    await addCredits(
      session.userId,
      session.creditsPurchased,
      sessionId,
      paymentIntentId,
    );
    evidence = await purchase();
  }
  if (
    !evidence ||
    evidence.userId !== session.userId ||
    evidence.type !== "purchase" ||
    evidence.amount !== session.creditsPurchased ||
    evidence.stripePaymentIntentId !== paymentIntentId
  ) {
    return { manualReview: "checkout_purchase_not_verified" };
  }
  if (session.status !== "completed") {
    await markCheckoutSessionCompletedRecord(db, {
      sessionId,
      paymentIntentId,
      now,
    });
  }
  const persistedSession = await db.query.stripeCheckoutSessions.findFirst({
    where: eq(stripeCheckoutSessions.id, sessionId),
  });
  if (
    persistedSession?.status !== "completed" ||
    persistedSession.paymentIntentId !== paymentIntentId
  ) {
    return { manualReview: "checkout_fulfillment_incomplete" };
  }
  return null;
}

/**
 * Mark a checkout session as completed only through verified fulfillment.
 * Late expiry notices must never overwrite a completed receipt.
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
    .where(
      and(
        eq(stripeCheckoutSessions.id, sessionId),
        eq(stripeCheckoutSessions.status, "pending"),
        sql`NOT EXISTS (SELECT 1 FROM credit_transactions t
          WHERE t.stripe_session_id=${stripeCheckoutSessions.id}
            AND t.user_id=${stripeCheckoutSessions.userId} AND t.type='purchase')`,
      ),
    );
}

/**
 * Get a checkout session by ID
 */
export async function getCheckoutSession(sessionId: string) {
  return db.query.stripeCheckoutSessions.findFirst({
    where: eq(stripeCheckoutSessions.id, sessionId),
  });
}

export async function getOwnedCheckoutPaymentStatus(
  userId: string,
  sessionHint: string | null,
): Promise<{
  id: string;
  status: "pending" | "credited" | "canceled" | "review";
  credits: number;
} | null> {
  const sessionId = stripeObjectId(sessionHint);
  if (sessionHint !== null && !sessionId?.startsWith("cs_")) return null;
  const checkout = await db.query.stripeCheckoutSessions.findFirst({
    where: and(
      eq(stripeCheckoutSessions.userId, userId),
      sessionId
        ? eq(stripeCheckoutSessions.id, sessionId)
        : eq(stripeCheckoutSessions.status, "pending"),
    ),
    orderBy: [
      desc(stripeCheckoutSessions.createdAt),
      desc(stripeCheckoutSessions.id),
    ],
  });
  if (!checkout) return null;
  const review = await db.query.integrationDeadLetters.findFirst({
    columns: { id: true },
    where: and(
      eq(integrationDeadLetters.queueName, "stripe-wallet-review"),
      eq(integrationDeadLetters.status, "pending"),
      sql`(json_extract(CASE WHEN json_valid(payload) THEN payload END, '$.objectId')=${checkout.id}
        OR json_extract(CASE WHEN json_valid(payload) THEN payload END, '$.paymentIntentId')=${checkout.paymentIntentId})`,
    ),
  });
  const purchase =
    checkout.status === "completed"
      ? await db.query.creditTransactions.findFirst({
          columns: { id: true },
          where: and(
            eq(creditTransactions.userId, userId),
            eq(creditTransactions.type, "purchase"),
            eq(creditTransactions.stripeSessionId, checkout.id),
            eq(creditTransactions.amount, checkout.creditsPurchased),
            checkout.paymentIntentId
              ? eq(
                  creditTransactions.stripePaymentIntentId,
                  checkout.paymentIntentId,
                )
              : sql`0`,
          ),
        })
      : null;
  const status = review
    ? "review"
    : purchase
      ? "credited"
      : checkout.status === "pending"
        ? "pending"
        : checkout.status === "expired"
          ? "canceled"
          : "review";
  return { id: checkout.id, status, credits: checkout.creditsPurchased };
}
