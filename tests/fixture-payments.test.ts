// @vitest-environment node
import Stripe from "stripe";
import { expect, it } from "vitest";
import {
  checkout,
  receiveTestEvent,
  testEnvelope,
} from "~/lib/v2/checkout.server";
import { fixture } from "./mocks/care-space";

async function wallet() {
  const f = await fixture();
  const { db, mei, kai } = f;
  const secret = crypto.randomUUID();
  const order = await checkout(db, mei, "request");
  const other = await checkout(db, kai, "request");
  const send = ({ raw, signature }: { raw: string; signature: string }) =>
    receiveTestEvent(db, secret, raw, signature);
  const event = (state: "paid" | "unpaid" | "refunded", id = order) =>
    testEnvelope(secret, id, state);
  const sign = async (raw: string) => ({
    raw,
    signature: await new Stripe(
      "fixture-only",
    ).webhooks.generateTestHeaderStringAsync({
      payload: raw,
      secret,
      cryptoProvider: Stripe.createSubtleCryptoProvider(),
    }),
  });
  const balance = async () =>
    (
      await db
        .prepare("SELECT payer,amount FROM credit_ledger ORDER BY rowid")
        .all()
    ).results;
  return { ...f, order, other, send, event, sign, balance };
}

it("rejects an absent order, malformed signed data and conflicting event IDs across wallets", async () => {
  const { db, mei, order, other, event, sign, send, balance } = await wallet();
  expect(await checkout(db, mei, "request")).toBe(order);
  expect(other).not.toBe(order);
  await expect(
    send(await event("paid", crypto.randomUUID())),
  ).rejects.toMatchObject({ status: 409 });
  const paid = await event("paid");
  await send(paid);
  await send(paid);
  for (const raw of [
    paid.raw + " ",
    paid.raw.replaceAll(order, other),
    paid.raw.replace('"paid"', '"unpaid"'),
  ]) {
    await expect(send(await sign(raw))).rejects.toMatchObject({ status: 409 });
  }
  for (const raw of [
    JSON.stringify({ livemode: false, object: "event" }),
    paid.raw.replace("evt_", "bad_"),
    paid.raw.replace('"amount_total":100', '"amount_total":1'),
    paid.raw.replace('"usd"', '"eur"'),
  ]) {
    await expect(send(await sign(raw))).rejects.toMatchObject({ status: 400 });
  }
  expect(await balance()).toEqual([{ payer: "mei", amount: 1 }]);
});

it("never credits a refund-first purchase and reports the final state on lost replies", async () => {
  const { event, send, balance, other } = await wallet();
  const paid = await event("paid");
  expect(await send(await event("unpaid"))).toBe("pending");
  expect(await send(await event("refunded"))).toBe("refunded");
  expect(await send(paid)).toBe("refunded");
  expect(await send(paid)).toBe("refunded");
  expect(await balance()).toEqual([]);
  const second = await event("paid", other);
  expect(await send(second)).toBe("credited");
  expect(await send(await event("unpaid", other))).toBe("credited");
  expect(await send(await event("refunded", other))).toBe("refunded");
  expect(await send(second)).toBe("refunded");
  expect(await balance()).toEqual([
    { payer: "kai", amount: 1 },
    { payer: "kai", amount: -1 },
  ]);
});

it("commits the receipt with its effect, keeps the terms fixed and never repairs a damaged credit by replay", async () => {
  const { sqlite, event, send, balance } = await wallet();
  const paid = await event("paid");
  sqlite.run(
    "CREATE TRIGGER busy BEFORE INSERT ON credit_ledger BEGIN SELECT RAISE(ABORT,'busy'); END",
  );
  await expect(send(paid)).rejects.toThrow();
  expect(sqlite.exec("SELECT id FROM fixture_payment_events")).toHaveLength(0);
  sqlite.run("DROP TRIGGER busy");
  await send(paid);
  for (const sql of [
    "UPDATE fixture_purchases SET cents=1",
    "UPDATE fixture_purchases SET payer='kai' WHERE payer='mei'",
    "DELETE FROM fixture_purchases WHERE payer='kai'",
    "UPDATE fixture_payment_events SET state='unpaid'",
    "DELETE FROM fixture_payment_events",
    "INSERT INTO credit_ledger SELECT 'event:other',payer,-1,'refund:'||payment,unixepoch() FROM fixture_purchases WHERE payer='mei'",
  ])
    expect(() => sqlite.run(sql)).toThrow();
  sqlite.run("DROP TRIGGER ledger_no_delete; DELETE FROM credit_ledger");
  await expect(send(paid)).rejects.toMatchObject({ status: 409 });
  await expect(send(await event("paid"))).rejects.toMatchObject({
    status: 409,
  });
  expect(await balance()).toEqual([]);
});

it("shows only the active owner's recent activity, without case, provider or payment identifiers", async () => {
  const { db, mei, kai, send, event, order, other, sqlite } = await wallet();
  const { walletActivity } = await import("~/lib/v2/wallet.server");
  expect(await walletActivity(db, kai)).toEqual({ balance: 0, recent: [] });
  await send(await event("paid"));
  await send(await event("paid"));
  await send(await event("paid", other));
  await send(await event("refunded"));
  const own = await walletActivity(db, mei);
  expect(own).toEqual({
    balance: 0,
    recent: [
      { position: 2, kind: "refund", amount: -1, recorded: expect.any(Number) },
      { position: 1, kind: "payment", amount: 1, recorded: expect.any(Number) },
    ],
  });
  expect(JSON.stringify(own)).not.toContain(order);
  expect(await walletActivity(db, kai)).toMatchObject({
    balance: 1,
    recent: [{ kind: "payment", amount: 1 }],
  });
  await expect(
    walletActivity(db, { ...mei, session: kai.session }),
  ).rejects.toMatchObject({ status: 403 });
  sqlite.run("DELETE FROM session WHERE userId='mei'");
  await expect(walletActivity(db, mei)).rejects.toMatchObject({ status: 403 });
  await expect(checkout(db, mei, "request")).rejects.toMatchObject({
    status: 403,
  });
});
it("checks the restored payment and refund against the first qualifying receipts", async () => {
  const { db, send, event, sqlite } = await wallet();
  const { verifyPaymentLedger } = await import(
    "../scripts/v2/verify-payment-ledger.mjs"
  );
  const audit = () =>
    verifyPaymentLedger(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  await send(await event("paid"));
  await send(await event("paid"));
  await send(await event("refunded"));
  await send(await event("refunded"));
  const expected = {
    orders: 2,
    receipts: 4,
    legacy: 0,
    credited: 1,
    refunded: 1,
    refundFirst: 0,
  };
  expect(await audit()).toEqual(expected);
  for (const damage of [
    "DROP TRIGGER ledger_no_delete; DELETE FROM credit_ledger WHERE amount=1",
    "DROP TRIGGER ledger_append_only; UPDATE credit_ledger SET payer='kai' WHERE amount=-1",
    "DROP TRIGGER immutable_payment_receipt; UPDATE fixture_payment_events SET state='unpaid' WHERE rowid=1",
    "DROP TRIGGER immutable_payment_receipt; UPDATE fixture_payment_events SET body_digest='bad'",
    "DROP TRIGGER immutable_purchase; UPDATE fixture_purchases SET credits=100",
    "DROP TRIGGER ledger_append_only; UPDATE credit_ledger SET id='event:evt_late' WHERE amount=1",
  ]) {
    sqlite.run("SAVEPOINT clean; " + damage);
    await expect(audit()).rejects.toThrow(/payment/);
    sqlite.run("ROLLBACK TO clean; RELEASE clean");
  }
  expect(await audit()).toEqual(expected);
});

it("limits activity after filtering by owner and retains the full balance", async () => {
  const { db, mei, kai } = await wallet();
  const { walletActivity } = await import("~/lib/v2/wallet.server");
  const { creditFixture } = await import("~/lib/v2/analysis.server");
  for (let n = 1; n <= 23; n++) {
    const id = "seed-" + n;
    await creditFixture(db, mei, id, id);
    await creditFixture(db, kai, "other-" + id, "other-" + id);
  }
  const { balance, recent } = await walletActivity(db, mei);
  expect(balance).toBe(23);
  expect(recent.map((entry) => entry.position)).toEqual(
    Array.from({ length: 20 }, (_, i) => 23 - i),
  );
});
