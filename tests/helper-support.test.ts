// @vitest-environment node

import { expect, it } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { fixture } from "./mocks/care-space";

async function setup() {
  const f = await fixture();
  const { db, mei, lin, kai, nora, reviewer } = f;
  type Person = typeof lin;
  const read = (person: Person) => readCase(db, person, "mei");
  async function join(person: Person, key = person.id, caseId = "mei") {
    const invite = await mutate(db, caseId === "mei" ? mei : kai, caseId, key, {
      kind: "invite",
      recipient: person.id + "@example.test",
      scope: "coordinate",
    });
    return (
      await mutate(db, person, caseId, key, {
        kind: "accept",
        invitation: invite.id,
      })
    ).id;
  }
  const sender = await join(lin);
  const target = await join(kai);
  const other = await join(nora);
  const hidden = await join(reviewer);
  const choice = (
    person: Person,
    grant: string,
    enabled = true,
    prior: string | null = null,
    key = crypto.randomUUID(),
  ) =>
    mutate(db, person, "mei", key, {
      kind: "supportAvailability",
      grant,
      enabled,
      prior,
    });
  const input = (offers: string[]) =>
    ({
      kind: "helperSupport",
      grant: sender,
      offers,
      text: "Please cover my shift",
      reviewed: true,
    }) as const;
  return { ...f, read, join, choice, sender, target, other, hidden, input };
}

it("shares a separate request with selected volunteers only, including room refreshes", async () => {
  const {
    db,
    lin,
    mei,
    kai,
    nora,
    reviewer,
    read,
    choice,
    sender,
    target,
    other,
    hidden,
    input,
  } = await setup();
  const patient = await read(mei);
  expect((await read(lin)).helperSupport?.helpers).toEqual([]);
  const a = await choice(kai, target);
  const b = await choice(nora, other);
  expect((await read(lin)).helperSupport?.helpers).toEqual([
    { id: a.id, name: "kai" },
    { id: b.id, name: "nora" },
  ]);
  await mutate(db, lin, "mei", "private", {
    kind: "pulse",
    text: "private distress",
  });
  const unselected = await read(reviewer);
  const request = input([b.id, a.id]);
  const sent = await mutate(db, lin, "mei", "one", request);
  expect(await mutate(db, lin, "mei", "one", input([a.id, b.id]))).toEqual(
    sent,
  );
  expect((await read(lin)).helperSupport?.requests).toMatchObject([
    { text: request.text, recipients: ["kai", "nora"] },
  ]);
  const change = changeFor(request, sent.id, lin.id);
  const hint = (actor: typeof mei, grant: string | null) =>
    hintFor(
      db,
      { actor, grant, caseId: "mei", scope: grant ? "coordinate" : "patient" },
      change,
    );
  for (const [actor, grant] of [
    [kai, target],
    [nora, other],
    [lin, sender],
  ] as const) {
    const view = await read(actor);
    expect(view.helperSupport?.requests).toMatchObject([
      { author: "lin", text: request.text },
    ]);
    if (actor !== lin) {
      expect(view.helperSupport?.requests[0]?.recipients).toBeNull();
      expect(JSON.stringify(view)).not.toContain("private distress");
    }
    expect(await hint(actor, grant)).toBe("refresh");
  }
  expect(await read(mei)).toEqual(patient);
  expect(await read(reviewer)).toEqual(unselected);
  expect(await hint(mei, null)).toBe("skip");
  expect(await hint(reviewer, hidden)).toBe("skip");
});

it("fences stale choices, pending sends, role changes, old tabs and cross-case selections", async () => {
  const {
    db,
    mei,
    lin,
    nora,
    kai,
    read,
    choice,
    join,
    target,
    other,
    input,
    sender,
  } = await setup();
  const a = await choice(kai, target);
  const b = await choice(nora, other);
  const sent = await mutate(db, lin, "mei", "first", input([a.id]));
  const stop = await choice(kai, target, false, a.id);
  expect((await read(kai)).helperSupport?.requests).toEqual([]);
  const c = await choice(kai, target, true, stop.id);
  await expect(choice(kai, target, false, a.id)).rejects.toMatchObject({
    status: 409,
  });
  expect((await read(kai)).helperSupport?.requests).toEqual([]);
  const hint = changeFor(input([a.id]), sent.id, lin.id);
  expect(
    await hintFor(
      db,
      { actor: kai, caseId: "mei", grant: target, scope: "coordinate" },
      hint,
    ),
  ).toBe("skip");
  const foreign = await join(nora, "foreign", "kai");
  const foreignChoice = await mutate(db, nora, "kai", "ready", {
    kind: "supportAvailability",
    grant: foreign,
    prior: null,
    enabled: true,
  });
  const self = await choice(lin, sender);
  for (const stale of [a.id, foreignChoice.id, self.id, target]) {
    await expect(
      mutate(db, lin, "mei", "stale", input([b.id, stale])),
    ).rejects.toMatchObject({ status: 409 });
  }
  await expect(
    mutate(db, lin, "mei", "duplicates", input([b.id, b.id])),
  ).rejects.toMatchObject({ status: 400 });
  expect((await read(nora)).helperSupport?.requests).toEqual([]);
  await mutate(db, lin, "mei", "second", input([c.id]));
  await mutate(db, mei, "mei", "lower", { kind: "downgrade", grant: target });
  expect((await read(kai)).helperSupport).toBeNull();
  await expect(choice(kai, target, false, c.id)).rejects.toMatchObject({
    status: 403,
  });
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: target });
  const fresh = await join(kai, "again");
  await choice(kai, fresh);
  expect((await read(kai)).helperSupport?.requests).toEqual([]);
  await expect(
    mutate(db, lin, "mei", "stale", input([c.id])),
  ).rejects.toMatchObject({ status: 409 });
  await mutate(db, mei, "mei", "removeLin", { kind: "revoke", grant: sender });
  await join(lin, "another");
  await expect(
    mutate(db, lin, "mei", "first", input([a.id])),
  ).rejects.toMatchObject({ status: 404 });
  expect((await read(lin)).helperSupport?.requests).toEqual([]);
});

it("checks restored consent, audiences and content, removing requests only after clearance", async () => {
  const { verifyHelperHistory } = await import(
    "../scripts/v2/helper-drill.mjs"
  );
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const { db, sqlite, mei, kai, lin, nora, choice, target, other, input } =
    await setup();
  const a = await choice(kai, target);
  const b = await choice(nora, other);
  await mutate(db, lin, "mei", "sent", input([a.id, b.id]));
  await choice(kai, target, false, a.id);
  const counts = { choices: 3, requests: 1, recipients: 2 };
  expect(await verifyHelperHistory(db)).toEqual(counts);
  for (const corruption of [
    "UPDATE support_choices SET enabled=0",
    "UPDATE helper_requests SET body='swapped'",
    "DELETE FROM helper_audience WHERE rowid=(SELECT min(rowid) FROM helper_audience)",
    "UPDATE care_events SET actor='mei' WHERE kind='helperSupport'",
  ]) {
    sqlite.run("SAVEPOINT prior; " + corruption);
    await expect(verifyHelperHistory(db)).rejects.toThrow(/helper support/i);
    sqlite.run("ROLLBACK TO prior; RELEASE prior");
  }
  await requestErasure(db, mei, "mei");
  expect(await verifyHelperHistory(db)).toEqual(counts);
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  const bucket = {
    list: async () => ({ objects: [], truncated: false }),
  } as unknown as R2Bucket;
  await reconcileErasure(db, bucket, "mei");
  expect(await reconcileErasure(db, bucket, "mei")).toBe("verified");
  expect(await verifyHelperHistory(db)).toEqual({
    choices: 0,
    requests: 0,
    recipients: 0,
  });
});

it("discards an in-flight request and volunteer list on opt-out without affecting other recipients", async () => {
  const { verifyCaseView } = await import("~/lib/v2/attestation.server");
  const { db, lin, kai, nora, choice, read, target, other, input } =
    await setup();
  const a = await choice(kai, target);
  const b = await choice(nora, other);
  await mutate(db, lin, "mei", "request", input([a.id, b.id]));
  const page = async (actor: typeof lin) => ({
    ...(await read(actor)),
    assigned: null,
  });
  const incoming = await page(kai);
  const sender = await page(lin);
  await verifyCaseView(db, kai, "mei", incoming);
  await verifyCaseView(db, lin, "mei", sender);
  const stopped = await choice(kai, target, false, a.id);
  await expect(verifyCaseView(db, kai, "mei", incoming)).rejects.toMatchObject({
    status: 404,
  });
  await expect(verifyCaseView(db, lin, "mei", sender)).rejects.toMatchObject({
    status: 404,
  });
  await choice(kai, target, true, stopped.id);
  const fresh = await page(kai);
  if (!fresh.helperSupport || !incoming.helperSupport)
    throw new Error("Missing helper view");
  await expect(
    verifyCaseView(db, kai, "mei", {
      ...fresh,
      helperSupport: {
        ...fresh.helperSupport,
        requests: incoming.helperSupport.requests,
      },
    }),
  ).rejects.toMatchObject({ status: 404 });
  await verifyCaseView(db, kai, "mei", fresh);
  const remaining = await page(nora);
  expect(remaining.helperSupport?.requests).toHaveLength(1);
  await verifyCaseView(db, nora, "mei", remaining);
});
