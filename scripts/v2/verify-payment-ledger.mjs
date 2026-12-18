// Reconstruct the fixture wallet from historical receipts, without using the
// application views or storing a copy of the signed body in the rehearsal.
export async function verifyPaymentLedger(all) {
  const check = (ok) => {
    if (!ok) throw new Error("Invalid fixture payment history");
  };
  const orders = await all("SELECT * FROM fixture_purchases");
  const receipts = await all(
    "SELECT * FROM fixture_payment_events ORDER BY rowid",
  );
  const ledger = await all(`SELECT * FROM credit_ledger
 WHERE effect GLOB 'payment:pi_fixture_*' OR effect GLOB 'refund:pi_fixture_*' OR id GLOB 'event:evt_*'`);
  const observed = new Map(ledger.map((row) => [row.effect, row]));
  const payments = new Map();
  const counts = {
    orders: orders.length,
    receipts: receipts.length,
    legacy: 0,
    credited: 0,
    refunded: 0,
    refundFirst: 0,
  };
  for (const order of orders) {
    check(
      order.payment === "pi_fixture_" + order.id &&
        order.cents === 100 &&
        order.credits === 1 &&
        order.request.length > 0 &&
        !payments.has(order.payment),
    );
    payments.set(order.payment, {
      payer: order.payer,
      paid: false,
      closed: false,
    });
  }
  for (const event of receipts) {
    const order = payments.get(event.payment);
    check(
      order &&
        /^evt_[a-zA-Z0-9_-]{1,128}$/.test(event.id) &&
        ["paid", "unpaid", "refunded"].includes(event.state) &&
        Number.isSafeInteger(event.recorded),
    );
    if (event.body_digest === null) counts.legacy++;
    else check(/^[a-f0-9]{64}$/.test(event.body_digest));
    if (order.closed || event.state === "unpaid") continue;
    const paid = event.state === "paid";
    if (paid && order.paid) continue;
    if (!paid) {
      order.closed = true;
      if (!order.paid) {
        counts.refundFirst++;
        continue;
      }
    }
    const effect = (paid ? "payment:" : "refund:") + event.payment;
    const entry = observed.get(effect);
    check(
      entry &&
        entry.id === "event:" + event.id &&
        entry.payer === order.payer &&
        entry.amount === (paid ? 1 : -1) &&
        entry.recorded === event.recorded,
    );
    observed.delete(effect);
    if (paid) {
      order.paid = true;
      counts.credited++;
    } else counts.refunded++;
  }
  check(!observed.size);
  return counts;
}
