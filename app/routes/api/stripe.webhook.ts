import type { ActionFunctionArgs } from "react-router";
import type Stripe from "stripe";
import { createLogger } from "~/lib/observability/logger";
import {
  fulfillCheckoutSessionPurchase,
  isStripeConfigured,
  markCheckoutSessionExpired,
  verifyWebhookSignature,
} from "~/lib/services/stripe.server";

const logger = /* @__PURE__ */ createLogger("api.stripe.webhook");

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
    logger.error("Stripe webhook received but Stripe is not configured");
    return new Response(null, { status: 503 });
  }

  // Only accept POST requests
  if (request.method !== "POST") {
    return new Response(null, { status: 405 });
  }

  // Get the raw body and signature
  const payload = await request.text();
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    logger.error("Missing Stripe signature header");
    return new Response(null, { status: 400 });
  }

  let event: Stripe.Event;

  try {
    event = await verifyWebhookSignature(payload, signature);
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    logger.error("Webhook signature verification failed", undefined, err);
    return new Response(message, { status: 400 });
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
        logger.info("Unhandled Stripe webhook event", {
          eventType: event.type,
        });
    }

    return new Response(null, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "";
    logger.error(
      "Stripe webhook handler failed",
      { eventType: event.type },
      err,
    );
    return new Response(message, { status: 500 });
  }
}

/**
 * Handle checkout.session.completed event
 * Add credits to the user's balance
 */
async function handleCheckoutSessionCompleted(
  session: Stripe.Checkout.Session,
): Promise<void> {
  await fulfillCheckoutSessionPurchase({
    sessionId: session.id,
    paymentIntentId: session.payment_intent as string | undefined,
  });

  logger.info("Checkout fulfillment completed");
}

/**
 * Handle checkout.session.expired event
 * Mark the session as expired in our database
 */
async function handleCheckoutSessionExpired(
  session: Stripe.Checkout.Session,
): Promise<void> {
  await markCheckoutSessionExpired(session.id);
  logger.info("Checkout session marked expired");
}

/**
 * Loader - returns method not allowed for GET requests
 */
export function loader() {
  return new Response(null, { status: 405 });
}
