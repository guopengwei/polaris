import Stripe from "stripe";
import { z } from "zod";
import { type Actor, CareError } from "./care.server";
import { hash } from "./records.server";

// Local test envelopes only. This client never calls a Stripe endpoint.
const stripe = new Stripe("fixture-only");
const amount = 100;
export async function checkout(db: D1Database, actor: Actor, key: string) {
  const id = crypto.randomUUID();
  const session = db.withSession("first-primary");
  const owner = `SELECT userId FROM session s JOIN user u ON s.userId=u.id
 WHERE s.id=? AND s.userId=? AND expiresAt>unixepoch() AND u.emailVerified=1`;
  await session
    .prepare(`INSERT INTO fixture_purchases(id,payer,request,payment,cents,credits)
 SELECT ?,userId,?,?,?,1 FROM (${owner}) a
 WHERE NOT EXISTS(SELECT 1 FROM fixture_purchases p WHERE p.payer=a.userId AND p.request=?)`)
    .bind(id, key, "pi_fixture_" + id, amount, actor.session, actor.id, key)
    .run();
  const row = await session
    .prepare(`SELECT id FROM fixture_payment_status WHERE payer=(${owner})
 AND id=(SELECT id FROM fixture_purchases WHERE payer=? AND request=?)`)
    .bind(actor.session, actor.id, actor.id, key)
    .first<{ id: string }>();
  if (!row) throw new CareError(403);
  return row.id;
}
export async function testEnvelope(
  secret: string,
  id: string,
  state: "paid" | "unpaid" | "refunded",
) {
  const payment_intent = "pi_fixture_" + id;
  const refund = state === "refunded";
  const raw = JSON.stringify({
    id: "evt_" + crypto.randomUUID(),
    livemode: false,
    object: "event",
    type: refund ? "charge.refunded" : "checkout.session.completed",
    data: {
      object: refund
        ? {
            payment_intent,
            currency: "usd",
            amount_refunded: amount,
            refunded: true,
          }
        : {
            id: "cs_test_" + id,
            payment_intent,
            currency: "usd",
            amount_total: amount,
            payment_status: state,
            mode: "payment",
          },
    },
  });
  const signature = await stripe.webhooks.generateTestHeaderStringAsync({
    payload: raw,
    secret,
    cryptoProvider: Stripe.createSubtleCryptoProvider(),
  });
  return { raw, signature };
}
const fields = {
  payment_intent: z.string().regex(/^pi_fixture_[a-f0-9-]{36}$/),
  currency: z.literal("usd"),
};
const payment = z.union([
  z.object({
    ...fields,
    mode: z.literal("payment"),
    id: z.string(),
    amount_total: z.literal(amount),
    payment_status: z.enum(["paid", "unpaid"]),
  }),
  z.object({
    ...fields,
    amount_refunded: z.literal(amount),
    refunded: z.literal(true),
  }),
]);
export async function receiveTestEvent(
  db: D1Database,
  secret: string,
  raw: string,
  signature: string,
) {
  if (!secret || !signature) throw new CareError(400);
  const verified = await stripe.webhooks
    .constructEventAsync(
      raw,
      signature,
      secret,
      undefined,
      Stripe.createSubtleCryptoProvider(),
    )
    .catch(() => null);
  const envelope = z
    .object({
      id: z.string().regex(/^evt_[a-zA-Z0-9_-]{1,128}$/),
      livemode: z.literal(false),
      object: z.literal("event"),
      type: z.string(),
      data: z.object({ object: z.unknown() }),
    })
    .safeParse(verified);
  if (!envelope.success) throw new CareError(400);
  const event = envelope.data;
  const obj = payment.safeParse(event.data.object);
  if (!obj.success) throw new CareError(400);
  const data = obj.data;
  const id = data.payment_intent.slice("pi_fixture_".length);
  if (
    "refunded" in data
      ? event.type !== "charge.refunded"
      : event.type !== "checkout.session.completed" ||
        data.id !== "cs_test_" + id
  )
    throw new CareError(400);
  const state = "refunded" in data ? "refunded" : data.payment_status;
  const digest = await hash(new TextEncoder().encode(raw).buffer);
  const session = db.withSession("first-primary");
  await session
    .prepare(`INSERT INTO fixture_payment_events(id,payment,state,recorded,body_digest)
 SELECT ?,payment,?,unixepoch(),? FROM fixture_payment_status WHERE id=? AND payment=?
 AND NOT EXISTS(SELECT 1 FROM fixture_payment_events WHERE id=?)`)
    .bind(event.id, state, digest, id, data.payment_intent, event.id)
    .run();
  // Resolve uncertain commits from the exact original event plus its actual
  // wallet entries. Legacy receipts can match only by business fields.
  const status = await session
    .prepare(`SELECT CASE WHEN p.refunded IS NOT NULL THEN 'refunded'
 WHEN p.paid IS NOT NULL THEN 'credited' ELSE 'pending' END status
 FROM fixture_payment_status p JOIN fixture_payment_events e ON p.payment=e.payment
 WHERE p.id=? AND e.id=? AND e.state=? AND (e.body_digest IS NULL OR e.body_digest=?)
 AND NOT EXISTS(SELECT 1 FROM fixture_payment_effects f
 LEFT JOIN credit_ledger l ON l.id=f.id AND l.payer=f.payer AND l.amount=f.amount AND l.effect=f.effect
 WHERE f.payment=p.payment AND l.id IS NULL)
 AND NOT EXISTS(SELECT 1 FROM credit_ledger l LEFT JOIN fixture_payment_effects f
 ON f.payment=p.payment AND f.id=l.id AND f.effect=l.effect
 WHERE l.effect IN ('payment:'||p.payment,'refund:'||p.payment) AND f.id IS NULL)`)
    .bind(id, event.id, state, digest)
    .first<"pending" | "credited" | "refunded">("status");
  if (!status) throw new CareError(409);
  return status;
}
