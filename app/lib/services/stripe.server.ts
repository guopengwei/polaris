import { eq } from "drizzle-orm";
import Stripe from "stripe";
import { CREDITS_PER_ANALYSIS } from "~/lib/constants/credits";
import { db } from "~/lib/database/db.server";
import { stripeCheckoutSessions, stripeCustomers } from "~/lib/database/schema";
import { env } from "~/lib/env.server";
import { getMergedDictionary } from "~/lib/i18n/dictionaries.sync.server";
import { formatTranslation } from "~/lib/i18n/format";
import type { LanguageCode } from "~/lib/i18n/types";

let stripeClient: Stripe | null = null;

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
): Promise<string> {
  // Check if customer already exists
  const existingCustomer = await db.query.stripeCustomers.findFirst({
    where: eq(stripeCustomers.userId, userId),
  });

  if (existingCustomer) {
    return existingCustomer.stripeCustomerId;
  }

  // Create new Stripe customer
  const stripe = getStripeClient();
  const customer = await stripe.customers.create({
    email,
    name: name || undefined,
    metadata: {
      userId,
    },
  });

  // Store the customer record
  const now = new Date();
  await db.insert(stripeCustomers).values({
    id: crypto.randomUUID(),
    userId,
    stripeCustomerId: customer.id,
    email,
    createdAt: now,
    updatedAt: now,
  });

  return customer.id;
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

  // $1 per credit, quantity = number of credits
  const unitPriceCents = env.CREDIT_PRICE_CENTS;
  const totalAmountCents = credits * unitPriceCents;

  // Create Stripe Checkout Session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "payment",
    payment_method_types: ["card"],
    line_items: [
      {
        price_data: {
          currency: "usd",
          // Use pre-created product if configured, otherwise create inline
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
    expires_at: Math.floor(Date.now() / 1000) + 30 * 60, // 30 minutes
  });

  if (!session.url) {
    throw new Error("Failed to create checkout session URL");
  }

  // Store the session in our database
  const now = new Date();
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000); // 30 minutes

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

/**
 * Mark a checkout session as completed
 */
export async function markCheckoutSessionCompleted(
  sessionId: string,
  paymentIntentId?: string,
): Promise<void> {
  const now = new Date();
  await db
    .update(stripeCheckoutSessions)
    .set({
      status: "completed",
      paymentIntentId: paymentIntentId ?? null,
      completedAt: now,
      updatedAt: now,
    })
    .where(eq(stripeCheckoutSessions.id, sessionId));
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
