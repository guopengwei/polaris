import type Stripe from "stripe";
import { db } from "~/lib/database/db.server";
import { integrationDeadLetters } from "~/lib/database/schema";

export function stripeObjectId(value: unknown) {
  const id =
    typeof value === "object" && value !== null && "id" in value
      ? value.id
      : value;
  return typeof id === "string" && /^[A-Za-z0-9_]{3,255}$/u.test(id)
    ? id
    : null;
}

export function isWalletReviewEvent(type: string) {
  return (
    type === "charge.refunded" ||
    type.startsWith("charge.dispute.") ||
    type.startsWith("refund.") ||
    type.startsWith("charge.refund.")
  );
}

// Called only after signature verification. Store a bounded accounting
// projection, never raw provider payloads, metadata, billing details or names.
export async function recordStripeReview(event: Stripe.Event, reason: string) {
  const eventId = stripeObjectId(event.id);
  if (!eventId) throw new Error("invalid_stripe_event_id");
  const object = event.data.object as unknown as Record<string, unknown>;
  const amount = object.amount_refunded ?? object.amount_total ?? object.amount;
  const currency = object.currency;
  const now = new Date();
  await db
    .insert(integrationDeadLetters)
    .values({
      id: `stripe-review:${eventId}`,
      queueName: "stripe-wallet-review",
      payload: JSON.stringify({
        eventId,
        type: event.type,
        objectId: stripeObjectId(object.id),
        paymentIntentId: stripeObjectId(object.payment_intent),
        chargeId: stripeObjectId(
          object.object === "charge" ? object.id : object.charge,
        ),
        amountMinor: Number.isSafeInteger(amount) ? amount : null,
        currency:
          typeof currency === "string" && /^[a-z]{3}$/u.test(currency)
            ? currency
            : null,
        occurredAt: event.created,
        livemode: event.livemode,
      }),
      lastError: reason,
      attempts: 1,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoNothing();
}
