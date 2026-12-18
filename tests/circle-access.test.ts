// @vitest-environment node
import { expect, it } from "vitest";
import { verifyCaseView } from "~/lib/v2/attestation.server";
import { type Actor, mutate, readCase } from "~/lib/v2/care.server";
import {
  type Change,
  changeFor,
  hintFor,
  relayCircleRefreshes,
} from "~/lib/v2/live.server";
import { fixture } from "./mocks/care-space";

async function setup() {
  const f = await fixture();
  const { db, mei, lin, kai, nora } = f;
  const write = (
    actor: Actor,
    key: string,
    input: Parameters<typeof mutate>[4],
  ) => mutate(db, actor, "mei", key, input);
  async function add(person: Actor, key = person.id) {
    const { id: invitation } = await write(mei, key, {
      kind: "invite",
      recipient: `${person.id}@example.test`,
      scope: "coordinate",
    });
    return (await write(person, key, { kind: "accept", invitation })).id;
  }
  const a = await add(lin);
  const b = await add(kai);
  const c = await add(nora);
  const { id: post } = await write(mei, "post", {
    kind: "update",
    text: "Meeting point",
    recipients: [b, a],
  });
  const stop = { kind: "stopCircle", post, grant: b, confirmed: true } as const;
  const reply = {
    kind: "update" as const,
    parent: post,
    text: "At the entrance",
    recipients: [a, b],
  };
  const read = (actor = mei) => readCase(db, actor, "mei");
  const hint = (actor: Actor, grant: string, change: Change) =>
    hintFor(db, { caseId: "mei", actor, grant, scope: "coordinate" }, change);
  return { ...f, a, b, c, post, reply, stop, write, read, hint, add };
}
it("requires verified recipients at submission and keeps replies limited to the selection actually shown", async () => {
  const { sqlite, read, write, mei, lin, a, b, reply } = await setup();
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='kai'");
  await expect(
    write(mei, "new", { kind: "update", text: "New", recipients: [a, b] }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(write(lin, "stale", reply)).rejects.toMatchObject({
    status: 409,
  });
  expect((await read(lin)).updates[0]?.readers).toEqual([
    { id: a, name: "lin" },
  ]);
  expect((await read()).members.find((m) => m.id === b)?.circleReader).toBe(0);
  const narrow = { ...reply, recipients: [a] };
  await write(lin, "narrow", narrow);
  sqlite.run("UPDATE user SET emailVerified=1 WHERE id='kai'");
  await expect(write(lin, "not-shown", narrow)).rejects.toMatchObject({
    status: 409,
  });
  expect((await read({ id: "kai", session: "kai" })).updates).toHaveLength(1);
});

it("stops a single discussion including earlier and later replies while preserving other access", async () => {
  const {
    db,
    mei,
    kai,
    lin,
    nora,
    write,
    read,
    post,
    reply,
    stop,
    a,
    b,
    c,
    hint,
  } = await setup();
  const { id } = await write(kai, "reply", reply);
  await write(mei, "other", {
    kind: "update",
    text: "Different",
    recipients: [b],
  });
  const old = await read(kai);
  const receipt = await write(mei, "stop", stop);
  expect(await write(mei, "stop", stop)).toEqual(receipt);
  await expect(write(mei, "stop", { ...stop, grant: a })).rejects.toMatchObject(
    { status: 409 },
  );
  await expect(write(mei, "duplicate", stop)).rejects.toMatchObject({
    status: 409,
  });
  await expect(
    verifyCaseView(db, kai, "mei", { ...old, assigned: null }),
  ).rejects.toMatchObject({ status: 404 });
  expect((await read(kai)).updates.map((p) => p.text)).toEqual(["Different"]);
  expect((await read(lin)).updates).toMatchObject([
    { id: post, readers: [{ id: a }] },
    { id, author: "kai", readers: [{ id: a }] },
  ]);
  await expect(write(kai, "reply", reply)).rejects.toMatchObject({
    status: 404,
  });
  await expect(write(lin, "stale", reply)).rejects.toMatchObject({
    status: 409,
  });
  const next = { ...reply, text: "Only Lin and Mei", recipients: [a] };
  const later = await write(lin, "now", next);
  expect(await hint(kai, b, changeFor(next, later.id, lin.id))).toBe("skip");
  expect(await hint(kai, b, { kind: "visit", post })).toBe("skip");
  const change = changeFor(stop, receipt.id, mei.id);
  expect(await hint(kai, b, change)).toBe("refresh");
  expect(await hint(lin, a, change)).toBe("refresh");
  expect(await hint(nora, c, change)).toBe("skip");
  expect(JSON.stringify(await read(kai))).not.toContain(next.text);
});

it("refuses unauthorized, unrelated, nested and helper-authored discussion changes", async () => {
  const { mei, lin, write, stop, c, a, reply, read } = await setup();
  await expect(write(lin, "other", stop)).rejects.toMatchObject({
    status: 403,
  });
  const { id } = await write(lin, "reply", reply);
  const own = await write(lin, "mine", {
    kind: "update",
    text: "Observation",
    recipients: [a],
  });
  for (const [key, command] of Object.entries({
    unknown: { ...stop, grant: c },
    nested: { ...stop, post: id },
    observation: { ...stop, grant: a, post: own.id },
  })) {
    await expect(write(mei, key, command)).rejects.toMatchObject({
      status: 409,
    });
  }
  expect((await read()).updates).toHaveLength(3);
});

it("delivers only relevant withdrawal hints and retries after failure without notifying a new grant", async () => {
  const {
    db,
    sqlite,
    mei,
    lin,
    kai,
    nora,
    a,
    b,
    c,
    write,
    stop,
    add,
    hint,
    read,
  } = await setup();
  await write(mei, "stop", stop);
  expect(
    await relayCircleRefreshes(db, async () => {
      throw new Error("offline");
    }),
  ).toBe(1);
  await write(mei, "revoke", { kind: "revoke", grant: b });
  const replacement = await add(kai, "again");
  sqlite.run("UPDATE circle_refreshes SET due=0");
  let sent = 0;
  await relayCircleRefreshes(db, async (_, change) => {
    sent++;
    expect(await hint(lin, a, change)).toBe("refresh");
    expect(await hint(kai, replacement, change)).toBe("skip");
    expect(await hint(nora, c, change)).toBe("skip");
  });
  expect(sent).toBe(1);
  expect((await read(kai)).updates).toEqual([]);
});

it("rechecks co-readers after revocation without sending a hint about another discussion", async () => {
  const { mei, lin, a, b, c, nora, hint, write, read } = await setup();
  const removal = { kind: "revoke", grant: b } as const;
  const { id } = await write(mei, "remove", removal);
  const change = changeFor(removal, id, mei.id);
  expect(await hint(lin, a, change)).toBe("refresh");
  expect(await hint(nora, c, change)).toBe("skip");
  expect((await read(lin)).updates[0]?.readers.map((row) => row.id)).toEqual([
    a,
  ]);
});

it("lets the patient permanently stop sharing with a temporarily unverified reader", async () => {
  const { db, sqlite, mei, kai, lin, b, write, read, stop } = await setup();
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='kai'");
  expect((await read()).updates[0]?.removable).toContainEqual({
    id: b,
    name: "kai",
    verified: 0,
  });
  expect((await read(lin)).updates[0]?.removable).toEqual([]);
  await write(mei, "stop", stop);
  sqlite.run("UPDATE user SET emailVerified=1 WHERE id='kai'");
  expect((await read(kai)).updates).toEqual([]);
  expect(() => sqlite.run("DELETE FROM circle_stops")).toThrow(/immutable/);
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  await requestErasure(db, mei, "mei");
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  expect(
    await reconcileErasure(
      db,
      {
        list: async () => ({ objects: [], truncated: false }),
      } as unknown as R2Bucket,
      "mei",
    ),
  ).toBe("verified");
  expect(
    sqlite.exec(
      "SELECT (SELECT count(*) FROM circle_stops)+(SELECT count(*) FROM circle_refreshes)",
    )[0]?.values,
  ).toEqual([[0]]);
});

it("rolls back the stop and its audit when the refresh cannot be scheduled", async () => {
  const { sqlite, kai, mei, read, write, stop } = await setup();
  sqlite.run(
    "CREATE TRIGGER fail_stop BEFORE INSERT ON circle_refreshes BEGIN SELECT RAISE(ABORT,'storage'); END",
  );
  await expect(write(mei, "stop", stop)).rejects.toMatchObject({ status: 503 });
  expect((await read(kai)).updates).toHaveLength(1);
  expect(
    sqlite.exec("SELECT count(*) FROM care_events WHERE kind='stopCircle'")[0]
      ?.values,
  ).toEqual([[0]]);
});

it("checks the exact patient decision and rejects a restored reply widened after a stop", async () => {
  const { verifyCircleStops } = await import("../scripts/v2/verify-circle.mjs");
  const { db, sqlite, write, reply, lin, mei, stop, a, b } = await setup();
  const verify = () =>
    verifyCircleStops(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  await write(lin, "prior", reply);
  const { id } = await write(mei, "stop", stop);
  const after = await write(lin, "later", { ...reply, recipients: [a] });
  expect(await verify()).toBe(1);
  sqlite.run("SAVEPOINT good");
  sqlite.run("UPDATE care_events SET actor='lin' WHERE id=?", [id]);
  await expect(verify()).rejects.toThrow(/Circle/);
  sqlite.run("ROLLBACK TO good");
  sqlite.run(
    "INSERT INTO circle_audience(case_id,post,grant_id) VALUES('mei',?,?)",
    [after.id, b],
  );
  await expect(verify()).rejects.toThrow(/Circle/);
});
