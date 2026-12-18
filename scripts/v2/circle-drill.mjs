import assert from "node:assert/strict";
import { verifyCaseView } from "../../app/lib/v2/attestation.server.ts";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import { restoreActors } from "./restore-actors.mjs";
import { verifyCircleStops, verifyKeepsakes } from "./verify-circle.mjs";
import { verifyQuestions } from "./verify-questions.mjs";
import { verifyVisitShares } from "./verify-visits.mjs";

export async function runCircleDrill(db) {
  const all = async (sql) => (await db.prepare(sql).all()).results;
  const before = await verifyCircleStops(all);
  const [owner, reader, writer] = await restoreActors(db, [
    "owner",
    "reader",
    "writer",
  ]);
  const c = owner.id;
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(c, c)
    .run();
  const write = (actor, key, input) => mutate(db, actor, c, key, input);
  const grant = async (actor) => {
    const { id: invitation } = await write(owner, actor.id, {
      kind: "invite",
      scope: "coordinate",
      recipient: actor.id + "@example.test",
    });
    return (await write(actor, "claim", { kind: "accept", invitation })).id;
  };
  const a = await grant(reader);
  const b = await grant(writer);
  const recipients = [a, b];
  let posted = 0;
  for (let i = 0; i < 10; i++) {
    const { id: post } = await write(owner, "start" + i, {
      kind: "update",
      text: "Shared update",
      recipients,
    });
    const stop = () =>
      write(owner, "stop" + i, {
        kind: "stopCircle",
        post,
        grant: a,
        confirmed: true,
      });
    const reply = () =>
      write(writer, "reply" + i, {
        kind: "update",
        parent: post,
        recipients,
        text: "Earlier reply",
      });
    if (i === 0) await stop();
    if (i === 1) await reply();
    const [withdrawal, message] = await Promise.allSettled([stop(), reply()]);
    assert.equal(withdrawal.status, "fulfilled");
    assert.deepEqual(await stop(), withdrawal.value);
    if (message.status === "fulfilled") {
      posted++;
      assert.deepEqual(await reply(), message.value);
    } else {
      assert.equal(message.reason.status, 409);
      await assert.rejects(reply(), { status: 409 });
    }
    await write(writer, "new" + i, {
      kind: "update",
      parent: post,
      recipients: [b],
      text: "Later reply",
    });
    assert.deepEqual((await readCase(db, reader, c)).updates, []);
    assert.equal(
      (await readCase(db, writer, c)).updates.length,
      2 * (i + 1) + posted,
    );
  }
  assert(posted >= 1 && posted <= 9);
  assert.equal(await verifyCircleStops(all), before + 10);
  console.log(
    "Two ordered and eight concurrent Circle stops and replies passed",
    { posted, blocked: 10 - posted },
  );
  // The same grant can independently hold a task and a summary. Stopping
  // access to the summary must not release a ride or remove its history.
  const { id: visit } = await write(owner, "visit", {
    kind: "visit",
    at: "2025-01-02T08:00:00-08:00",
    zone: "America/Los_Angeles",
    text: "Private visit",
  });
  const { id: question } = await write(owner, "question", {
    kind: "question",
    text: "Which entrance?",
  });
  const posts = [
    {
      kind: "shareVisit",
      visit,
      reviewed: true,
      text: "Visit copy",
      recipients,
      tasks: [{ text: "Ride", recipients: [a] }],
    },
    {
      kind: "shareQuestion",
      question,
      reviewed: true,
      confirmed: true,
      text: "Which entrance?",
      recipients,
    },
    {
      kind: "shareDraft",
      reviewed: true,
      confirmed: true,
      text: "Reviewed copy",
      recipients,
    },
  ];
  for (const input of posts) {
    const { id: post } = await write(owner, input.kind, input);
    const current = await readCase(db, reader, c);
    assert.deepEqual(
      current.updates.map((row) => row.text),
      [input.text],
    );
    assert.deepEqual(current.plan, []);
    if (input.kind === "shareVisit") {
      await write(reader, "ride", {
        kind: "claim",
        task: current.tasks[0].id,
        revision: 1,
      });
    }
    await write(owner, "stop-" + input.kind, {
      kind: "stopCircle",
      post,
      grant: a,
      confirmed: true,
    });
    const later = await readCase(db, reader, c);
    assert.deepEqual(later.updates, []);
    assert.equal(later.tasks[0].mine, 1);
    assert(
      (await readCase(db, writer, c)).updates.some((row) => row.id === post),
    );
  }
  assert.equal(await verifyCircleStops(all), before + 13);
  await verifyQuestions(all);
  await verifyVisitShares(all);
  console.log(
    "Three Circle copies withdrawn independently of a claimed ride and private originals",
  );

  // Hold a page after the data read. Stop and re-share the same keepsake
  // before the response check, without changing either person's grant.
  const initial = await verifyKeepsakes(all);
  const { id: entry } = await write(owner, "memory", {
    kind: "keepsake",
    text: "Garden",
    designated: true,
  });
  const share = { kind: "shareMemory", entry, grant: a, confirmed: true };
  const { id } = await write(owner, "first-copy", share);
  await write(owner, "independent-copy", { ...share, grant: b });
  const page = async (actor) => ({
    ...(await readCase(db, actor, c)),
    assigned: null,
  });
  const original = await page(reader);
  const independent = await page(writer);
  await verifyCaseView(db, reader, c, original);
  const stop = () =>
    write(owner, "stop-copy", {
      kind: "stopMemory",
      grant: a,
      share: id,
      confirmed: true,
    });
  const decisions = await Promise.all([stop(), stop()]);
  assert.deepEqual(decisions[0], decisions[1]);
  await assert.rejects(verifyCaseView(db, reader, c, original), {
    status: 404,
  });
  const replacement = await write(owner, "fresh-copy", share);
  assert.deepEqual(await stop(), decisions[0]);
  const current = await page(reader);
  assert.deepEqual(
    current.memories.map((m) => m.id),
    [replacement.id],
  );
  await verifyCaseView(db, reader, c, current);
  await verifyCaseView(db, writer, c, independent);
  await assert.rejects(verifyCaseView(db, reader, c, original), {
    status: 404,
  });
  assert.deepEqual(await verifyKeepsakes(all), {
    entries: initial.entries + 1,
    shares: initial.shares + 3,
    stops: initial.stops + 1,
  });
  console.log(
    "Concurrent keepsake stops, old page rejection, independent reader and fresh copy passed",
  );
}
