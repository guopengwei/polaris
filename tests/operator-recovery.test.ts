// @vitest-environment node
import { expect, it } from "vitest";
import {
  creditFixture,
  failGuide,
  insights,
  runGuide,
} from "~/lib/v2/analysis.server";
import { mutate, resolveCaseAccess } from "~/lib/v2/care.server";
import { canInspect } from "~/lib/v2/repair.server";
import { submitted } from "./mocks/v2-records";

async function setup() {
  const f = await submitted();
  const { db, sqlite, mei, lin, kai } = f;
  const { id: snapshot } = await mutate(db, mei, "mei", "accept", {
    kind: "review",
    document: f.id,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  });
  await creditFixture(db, mei, "payment", "order");
  const { id: run } = await mutate(db, mei, "mei", "buy", {
    kind: "guide",
    snapshot,
    price: 1,
    version: "simulation-v1",
    language: "en",
  });
  await failGuide(db, run);
  sqlite.run("INSERT INTO recovery_operators(actor) VALUES ('lin')");
  const request = { kind: "requestOperator", run, operator: lin.id } as const;
  const ask = (key = "ask") => mutate(db, mei, "mei", key, request);
  const { recoveryQueue, retryForPatient } = await import(
    "~/lib/v2/operator.server"
  );
  const queue = (actor = lin) => recoveryQueue(db, actor);
  const dispatched: string[] = [];
  const retry = (ticket: string, actor = lin) =>
    retryForPatient(db, actor, ticket, (id: string) => dispatched.push(id));
  return { ...f, run, request, ask, queue, retry, kai, dispatched };
}

it("allows one patient-authorized free retry, with a separate audit and no operator case access", async () => {
  const {
    db,
    lin,
    mei,
    kai,
    reviewer,
    dispatched,
    request,
    ask,
    queue,
    retry,
    run,
    storage,
  } = await setup();
  expect(await queue()).toEqual([]);
  expect(await resolveCaseAccess(db, lin, "mei")).toBeNull();
  expect(await canInspect(db, lin)).toBe(false);
  await expect(queue(reviewer)).rejects.toMatchObject({ status: 403 });
  await expect(mutate(db, kai, "kai", "other", request)).rejects.toMatchObject({
    status: 409,
  });
  const { id } = await ask();
  expect(await ask()).toEqual({ id });
  await expect(ask("twice")).rejects.toMatchObject({ status: 409 });
  expect(await queue()).toEqual([{ ticket: id, expires: expect.any(Number) }]);
  await expect(retry(id, reviewer)).rejects.toMatchObject({ status: 403 });
  await expect(
    retry(id, { id: lin.id, session: mei.session }),
  ).rejects.toMatchObject({ status: 403 });
  const [a, b] = await Promise.all([retry(id), retry(id)]);
  expect(a).toEqual(b);
  expect(await queue()).toEqual([]);
  await expect(
    mutate(db, mei, "mei", "race", { kind: "recover", run }),
  ).rejects.toMatchObject({ status: 409 });
  expect(
    await db
      .prepare("SELECT actor,kind FROM care_events WHERE id=?")
      .bind(a)
      .first(),
  ).toEqual({ actor: "lin", kind: "recover" });
  expect(
    await db.prepare("SELECT count(*) n FROM guide_recoveries").first("n"),
  ).toBe(1);
  await runGuide(db, a, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [
      { state: "published", price: 0 },
      { state: "interrupted", price: 1 },
    ],
  });
  await expect(insights(db, lin, "mei")).rejects.toMatchObject({ status: 404 });
  expect(await retry(id)).toBe(a);
  expect(dispatched).toEqual([a]);
  expect(
    await db.prepare("SELECT count(*) n FROM credit_ledger").first("n"),
  ).toBe(3);
});

it("revokes only the current ticket and never allows a cancellation to revoke a later ticket", async () => {
  const { db, mei, ask, retry, queue } = await setup();
  const { id: ticket } = await ask();
  const cancel = { kind: "cancelOperator", ticket } as const;
  await mutate(db, mei, "mei", "cancel", cancel);
  expect(await queue()).toEqual([]);
  await expect(retry(ticket)).rejects.toMatchObject({ status: 404 });
  const next = await ask("again");
  await mutate(db, mei, "mei", "cancel", cancel);
  expect(await queue()).toMatchObject([{ ticket: next.id }]);
  await expect(
    mutate(db, mei, "mei", "cancelagain", cancel),
  ).rejects.toMatchObject({ status: 409 });
  await retry(next.id);
});
it.each([
  "deadline",
  "identity",
  "session",
  "archive",
  "withdraw",
  "self",
  "revoke",
] as const)("fences a stale operator form after %s", async (reason) => {
  const {
    db,
    sqlite,
    mei,
    run,
    id: document,
    ask,
    queue,
    retry,
  } = await setup();
  const { id } = await ask();
  switch (reason) {
    case "deadline":
      sqlite.run("UPDATE care_events SET recorded=unixepoch()-900 WHERE id=?", [
        id,
      ]);
      break;
    case "identity":
      sqlite.run(
        "UPDATE user SET emailVerified=0 WHERE id='lin'; UPDATE user SET emailVerified=1 WHERE id='lin'",
      );
      break;
    case "session":
      sqlite.run("UPDATE session SET expiresAt=0 WHERE id='lin'");
      break;
    case "archive":
      await mutate(db, mei, "mei", "stop", {
        kind: "archive",
        confirmed: true,
        revision: 0,
      });
      await mutate(db, mei, "mei", "restore", {
        kind: "restore",
        confirmed: true,
        revision: 1,
      });
      break;
    case "withdraw":
      await mutate(db, mei, "mei", "remove", {
        kind: "withdraw",
        document,
        revision: 2,
      });
      break;
    case "self":
      await mutate(db, mei, "mei", "self", { kind: "recover", run });
      break;
    case "revoke":
      sqlite.run("UPDATE recovery_operators SET revoked=unixepoch()");
      break;
  }
  const revoked = ["session", "identity", "revoke"].includes(reason);
  if (revoked) await expect(queue()).rejects.toMatchObject({ status: 403 });
  else expect(await queue()).toEqual([]);
  await expect(retry(id)).rejects.toMatchObject({
    status: revoked ? 403 : 404,
  });
  expect(
    await db
      .prepare("SELECT count(*) FROM care_events WHERE actor='lin'")
      .first("count(*)"),
  ).toBe(0);
});
it("cancels reserved work if operator authority ends before publication", async () => {
  const { db, mei, sqlite, storage, ask, retry } = await setup();
  const { id } = await ask();
  const run = await retry(id);
  sqlite.run("UPDATE recovery_operators SET revoked=unixepoch()");
  await runGuide(db, run, storage);
  expect(await insights(db, mei, "mei")).toMatchObject({
    available: 1,
    runs: [{ state: "superseded", citations: [] }, { state: "interrupted" }],
  });
  expect(() =>
    sqlite.run("UPDATE recovery_operators SET revoked=NULL"),
  ).toThrow();
});
it("rejects a case membership for the isolated operator account", async () => {
  const { db, mei } = await setup();
  await expect(
    mutate(db, mei, "mei", "invite", {
      kind: "invite",
      recipient: "lin@example.test",
      scope: "view",
    }),
  ).rejects.toMatchObject({ status: 409 });
});

it("validates request attribution, cancellation and zero-cost settlement after restore and erasure", async () => {
  const { db, sqlite, mei, storage, ask, retry } = await setup();
  const { verifyOperatorHistory } = await import(
    "../scripts/v2/verify-operator.mjs"
  );
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const check = () =>
    verifyOperatorHistory(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  const first = await ask();
  await mutate(db, mei, "mei", "cancel", {
    kind: "cancelOperator",
    ticket: first.id,
  });
  const second = await ask("second");
  const id = await retry(second.id);
  await runGuide(db, id, storage);
  const counts = { requested: 2, cancelled: 1, started: 1 };
  expect(await check()).toEqual(counts);
  expect(() => sqlite.run("DELETE FROM recovery_actions")).toThrow();
  expect(() => sqlite.run("UPDATE recovery_requests SET revision=5")).toThrow();
  sqlite.run("UPDATE care_events SET actor='kai' WHERE id=?", [id]);
  await expect(check()).rejects.toThrow(/operator/i);
  sqlite.run("UPDATE care_events SET actor='lin' WHERE id=?", [id]);
  sqlite.run("UPDATE care_events SET recorded=recorded+1800 WHERE id=?", [id]);
  await expect(check()).rejects.toThrow(/operator/i);
  sqlite.run("UPDATE care_events SET recorded=recorded-1800 WHERE id=?", [id]);
  await requestErasure(db, mei, "mei");
  await expect(retry(second.id)).rejects.toMatchObject({ status: 404 });
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  expect(await reconcileErasure(db, storage, "mei")).toBe("pending");
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await check()).toEqual(counts);
  await expect(retry(second.id)).rejects.toMatchObject({ status: 404 });
  expect(await db.prepare("SELECT count(*) n FROM ai_runs").first("n")).toBe(0);
});
it("orders cancellation and retry atomically and rolls back admission if a later link fails", async () => {
  const { db, sqlite, mei, ask, retry, queue } = await setup();
  const { id: ticket } = await ask();
  sqlite.run(
    "CREATE TRIGGER fail_link BEFORE INSERT ON guide_recoveries BEGIN SELECT RAISE(ABORT,'fixture interruption'); END",
  );
  await expect(retry(ticket)).rejects.toMatchObject({ status: 503 });
  expect(await queue()).toMatchObject([{ ticket }]);
  expect(
    await db
      .prepare("SELECT count(*) n FROM care_events WHERE actor='lin'")
      .first("n"),
  ).toBe(0);
  sqlite.run("DROP TRIGGER fail_link");
  const out = await Promise.allSettled([
    retry(ticket),
    mutate(db, mei, "mei", "cancel", { kind: "cancelOperator", ticket }),
  ]);
  expect(out.filter((x) => x.status === "fulfilled")).toHaveLength(1);
  expect(
    await db.prepare("SELECT count(*) n FROM recovery_actions").first("n"),
  ).toBe(1);
  expect(
    await db.prepare("SELECT count(*) n FROM guide_recoveries").first("n"),
  ).toBe(out[0]?.status === "fulfilled" ? 1 : 0);
});
