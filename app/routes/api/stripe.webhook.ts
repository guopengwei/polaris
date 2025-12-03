import type { ActionFunctionArgs } from "react-router";
import type Stripe from "stripe";
import { addCredits } from "~/lib/services/credits.server";
import {
  getCheckoutSession,
  isStripeConfigured,
  markCheckoutSessionCompleted,
  markCheckoutSessionExpired,
  verifyWebhookSignature,
} from "~/lib/services/stripe.server";

/**
 * Stripe Webhook Handler
 *
 * Handles Stripe webhook events for payment processing.
 * This endpoint does NOT require authentication - it uses Stripe signature verification.
 *
 * POST /api/stripe/webhook
 */
export async function action({ request }: ActionFunctionArgs) {
  // Check if Stripe is configured
  if (!isStripeConfigured()) {
    console.error("Stripe webhook received but Stripe is not configured");
    return new Response("Stripe not configured", { status: 503 });
  }

  // Only accept POST requests
  if (request.method !== "POST") {
    return new Response("Method not allowed", { status: 405 });
  }

  // Get the raw body and signature
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    console.error("Missing Stripe signature header");
    return new Response("Missing signature", { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = verifyWebhookSignature(payload, signature);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Webhook signature verification failed:", message);
    return new Response(`Webhook Error: ${message}`, { status: 400 });
  }

  // Handle the event
  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutSessionCompleted(session);
        break;
      }

      case "checkout.session.expired": {
        const session = event.data.object as Stripe.Checkout.Session;
        await handleCheckoutSessionExpired(session);
        break;
      }

      default:
        // Log unhandled events but don't fail
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }

    return new Response("OK", { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error(`Error handling Stripe event ${event.type}:`, message);
    return new Response(`Webhook handler error: ${message}`, { status: 500 });
  }
}

/**
 * Handle checkout.session.completed event
 * Add credits to the user's balance
 */
async function handleCheckoutSessionCompleted(
  session: Stripe.Checkout.Session,
): Promise<void> {
  const userId = session.metadata?.userId;
  const creditsStr = session.metadata?.credits;

  if (!userId || !creditsStr) {
    console.error("Missing userId or credits in session metadata:", session.id);
    return;
  }

  const credits = Number.parseInt(creditsStr, 10);
  if (Number.isNaN(credits) || credits < 1) {
    console.error("Invalid credits value in session metadata:", creditsStr);
    return;
  }

  // Check if we've already processed this session (idempotency)
  const existingSession = await getCheckoutSession(session.id);
  if (existingSession?.status === "completed") {
    console.log(`Session ${session.id} already processed, skipping`);
    return;
  }

  // Add credits to user's balance
  await addCredits(
    userId,
    credits,
    session.id,
    session.payment_intent as string | undefined,
  );

  // Mark the session as completed
  await markCheckoutSessionCompleted(
    session.id,
    session.payment_intent as string | undefined,
  );

  console.log(
    `Added ${credits} credit(s) to user ${userId} from session ${session.id}`,
  );
}

/**
 * Handle checkout.session.expired event
 * Mark the session as expired in our database
 */
async function handleCheckoutSessionExpired(
  session: Stripe.Checkout.Session,
): Promise<void> {
  await markCheckoutSessionExpired(session.id);
  console.log(`Marked session ${session.id} as expired`);
}

/**
 * Loader - returns method not allowed for GET requests
 */
export function loader() {
  return new Response("Method not allowed", { status: 405 });
}
