import { and, eq } from "drizzle-orm";
import Stripe from "stripe";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import {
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
  const session = await db.query.stripeCheckoutSessions.findFirst({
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
  const existingPurchase = await db.query.creditTransactions.findFirst({
    where: and(
      eq(creditTransactions.userId, userId),
      eq(creditTransactions.stripeSessionId, args.sessionId),
      eq(creditTransactions.type, "purchase"),
    ),
  });

  // Recover safely if an older fulfillment wrote its unique ledger entry but
  // did not update the checkout record. The ledger remains the idempotency
  // source of truth, so this path never increments the wallet again.
  if (existingPurchase) {
    await markCheckoutSessionCompletedRecord(db, {
      sessionId: args.sessionId,
      paymentIntentId: args.paymentIntentId,
      now,
    });
    return;
  }

  const client = getStripeD1Client();
  const ledgerEntryId = crypto.randomUUID();
  const timestamp = toSqlTimestamp(now);
  const description = `Purchased ${creditsPurchased} credit${creditsPurchased > 1 ? "s" : ""}`;

  // D1 rejects explicit transaction control statements from Workers. Native
  // batch executes these conditional statements atomically and rolls the
  // entire batch back if any statement fails. The unique stripe_session_id
  // ledger row is the claim that makes retries and concurrent webhook
  // deliveries idempotent.
  const results = await client.batch([
    client
      .prepare(`
        insert into credit_balances (
          user_id,
          balance,
          reserved_balance,
          lifetime_purchased,
          lifetime_used,
          free_trial_used,
          created_at,
          updated_at
        ) values (?, 0, 0, 0, 0, 0, ?, ?)
        on conflict(user_id) do nothing
      `)
      .bind(userId, timestamp, timestamp),
    client
      .prepare(`
        insert into credit_transactions (
          id,
          user_id,
          type,
          amount,
          balance_after,
          stripe_session_id,
          stripe_payment_intent_id,
          description,
          created_at
        )
        select
          ?,
          checkout.user_id,
          'purchase',
          checkout.credits_purchased,
          balance.balance + checkout.credits_purchased,
          checkout.id,
          ?,
          ?,
          ?
        from stripe_checkout_sessions as checkout
        join credit_balances as balance on balance.user_id = checkout.user_id
        where checkout.id = ?
          and checkout.user_id = ?
          and checkout.credits_purchased = ?
          and checkout.status <> 'completed'
          and not exists (
            select 1
            from credit_transactions as existing
            where existing.stripe_session_id = checkout.id
          )
        on conflict do nothing
        returning id
      `)
      .bind(
        ledgerEntryId,
        args.paymentIntentId ?? null,
        description,
        timestamp,
        args.sessionId,
        userId,
        creditsPurchased,
      ),
    client
      .prepare(`
        update credit_balances
        set
          balance = balance + ?,
          lifetime_purchased = lifetime_purchased + ?,
          updated_at = ?
        where user_id = ?
          and exists (
            select 1
            from credit_transactions as purchase
            where purchase.id = ?
              and purchase.user_id = ?
              and purchase.type = 'purchase'
              and purchase.stripe_session_id = ?
          )
        returning balance
      `)
      .bind(
        creditsPurchased,
        creditsPurchased,
        timestamp,
        userId,
        ledgerEntryId,
        userId,
        args.sessionId,
      ),
    client
      .prepare(`
        update stripe_checkout_sessions
        set
          status = 'completed',
          payment_intent_id = ?,
          completed_at = ?,
          updated_at = ?
        where id = ?
          and user_id = ?
          and credits_purchased = ?
          and status <> 'completed'
          and exists (
            select 1
            from credit_transactions as purchase
            join credit_balances as balance
              on balance.user_id = purchase.user_id
            where purchase.id = ?
              and purchase.user_id = ?
              and purchase.type = 'purchase'
              and purchase.stripe_session_id = ?
              and balance.balance = purchase.balance_after
          )
        returning id
      `)
      .bind(
        args.paymentIntentId ?? null,
        timestamp,
        timestamp,
        args.sessionId,
        userId,
        creditsPurchased,
        ledgerEntryId,
        userId,
        args.sessionId,
      ),
  ]);

  const insertedLedgerRows = getD1BatchRows<{ id: string }>(results, 1);
  const updatedBalanceRows = getD1BatchRows<{ balance: number }>(results, 2);
  const completedSessionRows = getD1BatchRows<{ id: string }>(results, 3);
  if (
    insertedLedgerRows.length === 1 &&
    updatedBalanceRows.length === 1 &&
    completedSessionRows.length === 1
  ) {
    return;
  }

  // A concurrent delivery may have won the unique ledger claim and completed
  // the session immediately before this batch. Treat only that verified state
  // as success; every other partial outcome fails closed for Stripe to retry.
  const persistedSession = await db.query.stripeCheckoutSessions.findFirst({
    where: eq(stripeCheckoutSessions.id, args.sessionId),
  });
  if (persistedSession?.status === "completed") {
    return;
  }

  throw new Error(`checkout_fulfillment_incomplete:${args.sessionId}`);
}

function getStripeD1Client(): D1Database {
  const client = (db as typeof db & { $client?: D1Database }).$client;
  if (!client) {
    throw new Error("stripe_fulfillment_d1_client_unavailable");
  }
  return client;
}

function getD1BatchRows<T>(results: D1Result[], index: number): T[] {
  return (results[index]?.results ?? []) as T[];
}

function toSqlTimestamp(date: Date): number {
  return Math.floor(date.getTime() / 1000);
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
