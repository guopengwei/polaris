import assert from "node:assert/strict";
import {
  checkout,
  receiveTestEvent,
  testEnvelope,
} from "../../app/lib/v2/checkout.server.ts";
import { restoreActors } from "./restore-actors.mjs";
import { verifyPaymentLedger } from "./verify-payment-ledger.mjs";

// Run on the disposable restore copy with fresh accounts and a one-use
// local signing secret. No network connection or hosted Stripe session.
export async function exercisePayments(db) {
  const all = async (sql) => (await db.prepare(sql).all()).results;
  const before = await verifyPaymentLedger(all);
  const [owner, other] = await restoreActors(db, ["wallet", "wallet"]);
  const key = crypto.randomUUID();
  const orders = await Promise.all(
    Array.from({ length: 8 }, () => checkout(db, owner, key)),
  );
  assert.equal(new Set(orders).size, 1);
  const second = await checkout(db, other, key);
  assert.notEqual(second, orders[0]);
  const secret = crypto.randomUUID();
  const send = ({ raw, signature }) =>
    receiveTestEvent(db, secret, raw, signature);
  const event = (state, order = orders[0]) =>
    testEnvelope(secret, order, state);
  const paid = await event("paid");
  const results = await Promise.all(
    [
      paid,
      paid,
      ...(await Promise.all(Array.from({ length: 6 }, () => event("paid")))),
    ].map(send),
  );
  assert(results.every((r) => r === "credited"));
  const credit = await verifyPaymentLedger(all);
  assert.equal(credit.credited, before.credited + 1);
  await Promise.all(
    (await Promise.all(Array.from({ length: 6 }, () => event("refunded")))).map(
      send,
    ),
  );
  assert.equal(await send(paid), "refunded");
  assert.equal(await send(await event("refunded", second)), "refunded");
  assert.equal(await send(await event("paid", second)), "refunded");
  const after = await verifyPaymentLedger(all);
  assert.equal(after.credited, before.credited + 1);
  assert.equal(after.refunded, before.refunded + 1);
  assert.equal(after.refundFirst, before.refundFirst + 1);
  assert.equal(after.orders, before.orders + 2);
  assert.equal(after.receipts, before.receipts + 15);
  console.log(
    "Local checkout retries, eight payment deliveries, six refunds, refund before payment and wallet isolation passed",
  );
}
