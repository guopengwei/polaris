// @vitest-environment node
import { expect, it } from "vitest";
import { mutate } from "~/lib/v2/care.server";
import {
  acceptFixtureNotice,
  chooseDelivery,
  claimNotice,
  reconcileReceipts,
} from "~/lib/v2/delivery.server";
import { health } from "~/lib/v2/repair.server";
import {
  applyCredential,
  dispatchIntent,
  reviewCredential,
  teamInbox,
} from "~/lib/v2/team.server";
import { fixture, nurseAudience } from "./mocks/care-space";

async function assigned() {
  const f = await fixture();
  const { db, sqlite, mei, nora, reviewer } = f;
  await applyCredential(db, nora, "nurse");
  await reviewCredential(db, reviewer, nora.id, true);
  await chooseDelivery(db, nora, true);
  const invite = await mutate(db, mei, "mei", "invite", {
    kind: "invite",
    scope: "nurse",
    recipient: "nora@example.test",
  });
  const { id: team } = await mutate(db, nora, "mei", "join", {
    kind: "accept",
    invitation: invite.id,
  });
  const create = async () =>
    (
      await mutate(db, mei, "mei", crypto.randomUUID(), {
        kind: "checkin",
        text: "Synthetic",
        critical: true,
        ...(await nurseAudience(db, team)),
      })
    ).id;
  const id = await create();
  let now = Number(sqlite.exec("SELECT unixepoch()")[0]?.values[0]?.[0]);
  sqlite.create_function("unixepoch", () => now);
  const advance = (seconds = 60) => {
    now += seconds;
  };
  const current = () =>
    db
      .prepare("SELECT state,receipt FROM notification_intents WHERE id=?")
      .bind(id)
      .first();
  const claim = async () => {
    const attempt = await claimNotice(db, id, "fixture");
    if (!attempt) throw Error("Expected delivery claim");
    return attempt;
  };
  return { ...f, id, advance, team, current, claim, create };
}

it("recovers a stopped local claim and fences the expired caller during a second attempt", async () => {
  const { db, id, advance, current, claim, nora } = await assigned();
  const old = await claim();
  advance(59);
  await reconcileReceipts(db);
  expect(await current()).toMatchObject({ state: "sending" });
  advance(1);
  expect(await acceptFixtureNotice(db, id, old)).toBeNull();
  await Promise.all([reconcileReceipts(db), reconcileReceipts(db)]);
  expect(await current()).toMatchObject({ state: "pending" });
  const fresh = await claim();
  expect(fresh).not.toBe(old);
  expect(await acceptFixtureNotice(db, id, old)).toBeNull();
  expect(await current()).toMatchObject({ state: "sending" });
  const replies = await Promise.all([
    acceptFixtureNotice(db, id, fresh),
    acceptFixtureNotice(db, id, fresh),
  ]);
  expect(replies[0]).toBeTruthy();
  expect(replies[0]).toBe(replies[1]);
  advance();
  await reconcileReceipts(db);
  await dispatchIntent(db, id);
  expect(await current()).toEqual({ state: "sent", receipt: replies[0] });
  expect(await teamInbox(db, nora)).toMatchObject([
    { id, state: "open", revision: 1 },
  ]);
  expect(
    await db.prepare("SELECT count(*) n FROM delivery_attempts").first("n"),
  ).toBe(2);
});

it("never infers non-delivery for an opaque transport or accepts a different occurrence", async () => {
  const { db, id, current, create, advance } = await assigned();
  await expect(
    dispatchIntent(db, id, async () => {
      throw Error("unknown");
    }),
  ).rejects.toThrow("unknown");
  const other = await create();
  const claim = await claimNotice(db, other, "fixture");
  if (!claim) throw Error("Expected claim");
  expect(await acceptFixtureNotice(db, id, claim)).toBeNull();
  advance(600);
  await reconcileReceipts(db);
  await dispatchIntent(db, id);
  expect(await current()).toEqual({ state: "sending", receipt: null });
  expect(await health(db)).toMatchObject({ unknownSends: 1 });
});

it.each(["archive", "address", "optout", "revoke", "acknowledge"])(
  "suppresses an unaccepted local claim on %s",
  async (change) => {
    const { db, id, advance, claim, current, mei, nora, team, sqlite } =
      await assigned();
    const old = await claim();
    if (change === "archive")
      await mutate(db, mei, "mei", "archive", {
        kind: "archive",
        confirmed: true,
        revision: 0,
      });
    if (change === "address")
      sqlite.run("UPDATE user SET email='moved@example.test' WHERE id='nora'");
    if (change === "optout") await chooseDelivery(db, nora, false);
    if (change === "revoke")
      await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: team });
    if (change === "acknowledge")
      await mutate(db, nora, "mei", "ack", {
        kind: "acknowledge",
        item: id,
        revision: 1,
      });
    advance();
    await reconcileReceipts(db);
    expect(await acceptFixtureNotice(db, id, old)).toBeNull();
    expect(await current()).toEqual({ state: "suppressed", receipt: null });
  },
);

it("preserves the one acceptance if the patient archives before a lost reply is reconciled", async () => {
  const { db, id, claim, advance, current, mei } = await assigned();
  const attempt = await claim();
  const receipt = await acceptFixtureNotice(db, id, attempt);
  expect(receipt).toBeTruthy();
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  advance();
  await reconcileReceipts(db);
  expect(await current()).toEqual({ state: "sent", receipt });
});

it("bounds local delivery attempts and surfaces exhaustion without acknowledging the assignment", async () => {
  const { db, id, advance, current, claim, sqlite } = await assigned();
  for (let i = 0; i < 4; i++) {
    await claim();
    advance();
    await reconcileReceipts(db);
  }
  expect(await current()).toEqual({ state: "exhausted", receipt: null });
  expect(await health(db)).toMatchObject({
    exhaustedSends: 1,
    unacknowledged: 1,
  });
  await dispatchIntent(db, id);
  expect(
    await db.prepare("SELECT count(*) n FROM fixture_receipts").first("n"),
  ).toBe(0);
  expect(() => sqlite.run("UPDATE delivery_attempts SET expires=0")).toThrow();
  expect(() => sqlite.run("DELETE FROM delivery_attempts")).toThrow();
});

it("runs scheduled repair after a pre-acceptance crash and reconciles a lost commit during dispatch", async () => {
  const { default: ops } = await import("@workers/ops");
  const { db, id, claim, advance, current, create, sqlite } = await assigned();
  const stopped = await claim();
  advance();
  const env = {
    ENVIRONMENT: "development",
    CARE_SPACE_MODE: "fixture",
    DB: db,
  } as unknown as Parameters<typeof ops.scheduled>[1];
  await ops.scheduled({} as ScheduledController, env);
  expect(await current()).toMatchObject({
    state: "sent",
    receipt: expect.any(String),
  });
  expect(await acceptFixtureNotice(db, id, stopped)).toBeNull();
  const other = await create();
  sqlite.run(
    "CREATE TRIGGER lose_reply BEFORE UPDATE ON notification_intents WHEN NEW.state='sent' BEGIN SELECT RAISE(ABORT,'lost response'); END",
  );
  await expect(dispatchIntent(db, other)).rejects.toThrow(/lost response/);
  sqlite.run("DROP TRIGGER lose_reply");
  await Promise.all([dispatchIntent(db, other), reconcileReceipts(db)]);
  expect(
    await db.prepare("SELECT count(*) n FROM fixture_receipts").first("n"),
  ).toBe(2);
  expect(
    await db.prepare("SELECT count(*) n FROM delivery_attempts").first("n"),
  ).toBe(3);
  expect(await health(db)).toMatchObject({
    unknownSends: 0,
    unacknowledged: 2,
  });
});

it("detects damaged historic delivery evidence and removes receipts and claims on verified erasure", async () => {
  const { db, id, claim, sqlite, mei, advance } = await assigned();
  const { verifyDelivery } = await import("../scripts/v2/verify-delivery.mjs");
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const audit = () =>
    verifyDelivery(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  await claim();
  advance();
  await reconcileReceipts(db);
  await dispatchIntent(db, id);
  expect(await audit()).toMatchObject({ attempts: 2, accepted: 1 });
  for (const damage of [
    "DROP TRIGGER immutable_delivery_attempt; UPDATE delivery_attempts SET started=0",
    "DROP TRIGGER immutable_fixture_acceptance; UPDATE fixture_receipts SET attempt=(SELECT id FROM delivery_attempts WHERE ordinal=1)",
    "UPDATE notification_intents SET receipt='wrong'",
    "UPDATE delivery_targets SET revision=3",
  ]) {
    sqlite.run("SAVEPOINT saved; " + damage);
    await expect(audit()).rejects.toThrow(/delivery history/);
    sqlite.run("ROLLBACK TO saved; RELEASE saved");
  }
  await requestErasure(db, mei, "mei");
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  const storage = {
    list: async () => ({ objects: [], truncated: false }),
  } as unknown as R2Bucket;
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await audit()).toMatchObject({ attempts: 0, accepted: 0 });
  expect(
    await db.prepare("SELECT count(*) n FROM delivery_attempts").first("n"),
  ).toBe(0);
  expect(
    await db.prepare("SELECT count(*) n FROM fixture_receipts").first("n"),
  ).toBe(0);
});

it("keeps a legacy in-flight operation on hold without an attempt or a receipt", async () => {
  const { db, sqlite, id, advance, current } = await assigned();
  sqlite.run("UPDATE notification_intents SET state='sending'");
  advance(600);
  await reconcileReceipts(db);
  await dispatchIntent(db, id);
  expect(await current()).toEqual({ state: "sending", receipt: null });
  expect(await health(db)).toMatchObject({ unknownSends: 1 });
});

it("submits one generic reminder and never replays an uncertain provider attempt", async () => {
  const { sendVisitMail } = await import("../workers/ops/mail");
  const { db, mei, sqlite } = await fixture();
  sqlite.run("UPDATE user SET email='recipient@example.org' WHERE id='mei'");
  await chooseDelivery(db, mei, true);
  for (const lost of [false, true]) {
    const { id: visit } = await mutate(db, mei, "mei", crypto.randomUUID(), {
      kind: "visit",
      at: new Date(Date.now() + 3600000).toISOString(),
      zone: "UTC",
      text: "Private appointment",
    });
    const { id } = await mutate(db, mei, "mei", crypto.randomUUID(), {
      kind: "remind",
      visit,
      confirmed: true,
    });
    let calls = 0;
    const env = {
      DB: db,
      EMAIL: {
        send: async (message: unknown) => {
          calls++;
          expect(JSON.stringify(message)).not.toContain("Private appointment");
          expect(message).toMatchObject({ to: "recipient@example.org" });
          if (lost) throw Error("provider response lost");
          return { messageId: crypto.randomUUID() };
        },
      },
    };
    if (lost) await expect(sendVisitMail(env, id)).rejects.toThrow();
    else await sendVisitMail(env, id);
    await sendVisitMail(env, id);
    expect(calls).toBe(1);
    expect(
      await db
        .prepare("SELECT state FROM visit_reminders WHERE id=?")
        .bind(id)
        .first("state"),
    ).toBe(lost ? "pending" : "sent");
  }
});
