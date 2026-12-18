// @vitest-environment node
import { expect, it } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { visitBrief } from "~/lib/v2/visit";
import { assignedWork } from "~/lib/v2/work.server";
import { fixture } from "./mocks/care-space";

const past = {
  kind: "visit",
  at: "2025-01-02T08:00:00-08:00",
  zone: "America/Los_Angeles",
  text: "Private visit title",
} as const;
async function setup() {
  const f = await fixture();
  const { db, mei, lin, kai, nora } = f;
  async function invite(
    person: typeof lin,
    scope: "view" | "coordinate",
    key = person.id,
  ) {
    const { id: invitation } = await mutate(db, mei, "mei", key, {
      kind: "invite",
      scope,
      recipient: person.id + "@example.test",
    });
    return (
      await mutate(db, person, "mei", key, { kind: "accept", invitation })
    ).id;
  }
  const { id: visit } = await mutate(db, mei, "mei", "visit", past);
  const summary = await invite(lin, "view");
  const tasks = await invite(kai, "coordinate");
  const other = await invite(nora, "coordinate");
  const input = {
    kind: "shareVisit" as const,
    visit,
    reviewed: true as const,
    text: "Reviewed family summary",
    recipients: [summary],
    tasks: [
      { text: "Collect a form", recipients: [tasks] },
      { text: "Organize a ride", recipients: [tasks] },
    ],
  };
  return { ...f, input, summary, tasks, other, invite };
}
it("publishes a reviewed summary and independently scoped tasks once without exposing the visit", async () => {
  const { db, mei, lin, kai, nora, input, summary, tasks, other } =
    await setup();
  const [a, b] = await Promise.all([
    mutate(db, mei, "mei", "same", input),
    mutate(db, mei, "mei", "same", input),
  ]);
  expect(a).toEqual(b);
  await expect(
    mutate(db, mei, "mei", "different", input),
  ).rejects.toMatchObject({ status: 409 });
  const patient = await readCase(db, mei, "mei");
  expect(patient.plan).toMatchObject([{ id: input.visit, summary: a.id }]);
  expect(patient.tasks).toHaveLength(2);
  const family = await readCase(db, lin, "mei");
  expect(family.updates).toMatchObject([{ text: input.text }]);
  expect(family.tasks).toEqual([]);
  expect(JSON.stringify(family)).not.toContain(past.text);
  const helper = await readCase(db, kai, "mei");
  expect(helper.tasks.map((t) => t.text).sort()).toEqual(
    input.tasks.map((t) => t.text),
  );
  expect(helper.updates).toEqual([]);
  expect(JSON.stringify(helper)).not.toContain(input.text);
  expect(JSON.stringify(helper)).not.toContain(input.visit);
  expect((await assignedWork(db, kai)).map((t) => t.target).sort()).toEqual(
    patient.tasks.map((t) => t.id).sort(),
  );
  expect(await assignedWork(db, nora)).toEqual([]);
  const hint = changeFor(input, a.id, mei.id);
  for (const [actor, grant, scope, expected] of [
    [lin, summary, "view", "refresh"],
    [kai, tasks, "coordinate", "refresh"],
    [nora, other, "coordinate", "skip"],
  ] as const)
    expect(
      await hintFor(db, { actor, caseId: "mei", grant, scope }, hint),
    ).toBe(expected);
  const task = helper.tasks[0];
  if (!task) throw new Error("Expected a shared task");
  await mutate(db, kai, "mei", "claim", {
    kind: "claim",
    task: task.id,
    revision: task.revision,
  });
  expect((await readCase(db, mei, "mei")).tasks[0]?.assignee).toBe("kai");
});
it("rolls the entire packet back if a selected helper loses authority, including a late task", async () => {
  const { db, mei, kai, nora, input, other, invite } = await setup();
  const second = input.tasks[1];
  if (!second) throw new Error("Expected two proposed tasks");
  second.recipients = [other];
  await mutate(db, mei, "mei", "downgrade", {
    kind: "downgrade",
    grant: other,
  });
  await expect(mutate(db, mei, "mei", "send", input)).rejects.toMatchObject({
    status: 409,
  });
  expect(await readCase(db, mei, "mei")).toMatchObject({
    tasks: [],
    updates: [],
  });
  expect(await assignedWork(db, kai)).toEqual([]);
  expect(
    await db
      .prepare("select id from care_events where request_key='send'")
      .first(),
  ).toBeNull();
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: other });
  const newGrant = await invite(nora, "coordinate", "again");
  await expect(mutate(db, mei, "mei", "send", input)).rejects.toMatchObject({
    status: 409,
  });
  second.recipients = [newGrant];
  await mutate(db, mei, "mei", "send", input);
  expect((await readCase(db, nora, "mei")).tasks).toMatchObject([
    { text: "Organize a ride" },
  ]);
  expect((await readCase(db, kai, "mei")).tasks).toMatchObject([
    { text: "Collect a form" },
  ]);
});
it("refuses hidden, cross-case, unreviewed, rescheduled or future sources and unauthorized senders", async () => {
  const { db, mei, kai, input, summary } = await setup();
  const { id: foreign } = await mutate(db, kai, "kai", "own", past);
  const { id: future } = await mutate(db, mei, "mei", "future", {
    ...past,
    at: "2099-01-01T00:00:00Z",
  });
  const { id: question } = await mutate(db, mei, "mei", "question", {
    kind: "question",
    text: "Personal",
  });
  for (const visit of [foreign, future, question])
    await expect(
      mutate(db, mei, "mei", "invalid", { ...input, visit }),
    ).rejects.toMatchObject({ status: 409 });
  await expect(mutate(db, kai, "mei", "helper", input)).rejects.toMatchObject({
    status: 403,
  });
  await expect(
    mutate(db, mei, "mei", "unreviewed", {
      ...input,
      reviewed: false as never,
    }),
  ).rejects.toMatchObject({ status: 400 });
  await expect(
    mutate(db, mei, "mei", "repeat", {
      ...input,
      recipients: [summary, summary],
    }),
  ).rejects.toMatchObject({ status: 400 });
  const { id: replacement } = await mutate(db, mei, "mei", "move", {
    ...past,
    replaces: input.visit,
  });
  await expect(mutate(db, mei, "mei", "old", input)).rejects.toMatchObject({
    status: 409,
  });
  await mutate(db, mei, "mei", "valid", {
    ...input,
    visit: replacement,
    tasks: [],
  });
  expect((await readCase(db, mei, "mei")).tasks).toEqual([]);
});
it("does not restore access to prior summaries or work after archive and fresh grants", async () => {
  const { db, mei, lin, kai, input, invite } = await setup();
  const { id } = await mutate(db, mei, "mei", "send", input);
  await mutate(db, mei, "mei", "archive", {
    kind: "archive",
    confirmed: true,
    revision: 0,
  });
  expect(await readCase(db, mei, "mei")).toMatchObject({
    tasks: [],
    updates: [],
  });
  await mutate(db, mei, "mei", "restore", {
    kind: "restore",
    confirmed: true,
    revision: 1,
  });
  const grant = await invite(lin, "view", "new-view");
  await invite(kai, "coordinate", "new-work");
  expect((await readCase(db, lin, "mei")).updates).toEqual([]);
  expect(await assignedWork(db, kai)).toEqual([]);
  expect(
    await hintFor(
      db,
      { actor: lin, caseId: "mei", scope: "view", grant },
      changeFor(input, id, mei.id),
    ),
  ).toBe("skip");
});

it("prepares private changes since the last visit without copying them into the shared summary", async () => {
  const { db, mei, lin, input } = await setup();
  await mutate(db, mei, "mei", "next", {
    ...past,
    at: new Date(Date.now() + 3600000).toISOString(),
  });
  await mutate(db, mei, "mei", "self", {
    kind: "checkin",
    text: "Private change",
    critical: false,
  });
  await mutate(db, mei, "mei", "context", {
    kind: "context",
    text: "Private care context",
    intent: "Private intent",
    palliative: true,
    date: "2025-03-02",
    phase: "active",
  });
  const data = await readCase(db, mei, "mei");
  const brief = visitBrief(data.plan, Date.now(), [
    ...data.notes,
    { id: "earlier", text: "Previous note", recorded: 1 },
  ]);
  expect(brief).toMatchObject({
    within48Hours: true,
    checkins: [{ text: "Private change" }],
    changes: [{ text: "Private care context", kind: "context" }],
  });
  await mutate(db, mei, "mei", "send", input);
  expect(JSON.stringify(await readCase(db, lin, "mei"))).not.toContain(
    "Private",
  );
});

it("checks the original text and audience on restore and erases every link after clearance", async () => {
  const { verifyVisitShares } = await import("../scripts/v2/verify-visits.mjs");
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const { db, mei, input, sqlite, other, summary, tasks } = await setup();
  input.recipients = [other, summary];
  const ride = input.tasks[0];
  if (!ride) throw new Error("Expected a proposed task");
  ride.recipients = [tasks, other];
  const first = await mutate(db, mei, "mei", "publish", input);
  input.recipients.reverse();
  ride.recipients.reverse();
  expect(await mutate(db, mei, "mei", "publish", input)).toEqual(first);
  const all = async (sql: string) => (await db.prepare(sql).all()).results;
  const verify = () => verifyVisitShares(all);
  expect(await verify()).toEqual({ summaries: 1, tasks: 2 });
  sqlite.run(
    "SAVEPOINT visitCopy; DROP TRIGGER keep_task_body; UPDATE care_tasks SET body='altered' WHERE body='Collect a form'",
  );
  await expect(verify()).rejects.toThrow(/visit/i);
  sqlite.run("ROLLBACK TO visitCopy; RELEASE visitCopy");
  await mutate(db, mei, "mei", "remove", { kind: "revoke", grant: other });
  expect(await verify()).toEqual({ summaries: 1, tasks: 2 });
  sqlite.run("DELETE FROM circle_audience WHERE grant_id=?", [other]);
  await expect(verify()).rejects.toThrow(/visit/i);
  sqlite.run(
    "INSERT INTO circle_audience(case_id,post,grant_id) VALUES('mei',?,?)",
    [first.id, other],
  );
  await requestErasure(db, mei, "mei");
  expect(await verify()).toEqual({ summaries: 1, tasks: 2 });
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  const storage = {
    list: async () => ({ objects: [], truncated: false }),
  } as unknown as R2Bucket;
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await verify()).toEqual({ summaries: 0, tasks: 0 });
  expect(await all("SELECT 1 FROM visit_tasks")).toEqual([]);
});

it("lists only current reviewed record links for the patient preparing a visit", async () => {
  const { submitted } = await import("./mocks/v2-records");
  const { visitSources } = await import("~/lib/v2/records.server");
  const { db, mei, lin, id } = await submitted();
  const read = () => visitSources(db, mei, "mei");
  expect(await read()).toEqual([]);
  const review = {
    kind: "review",
    document: id,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  } as const;
  const first = await mutate(db, mei, "mei", "first", review);
  expect(await read()).toEqual([{ decision: first.id, date: review.date }]);
  const inv = await mutate(db, mei, "mei", "inv", {
    kind: "invite",
    scope: "coordinate",
    recipient: "lin@example.test",
  });
  await mutate(db, lin, "mei", "accept", {
    kind: "accept",
    invitation: inv.id,
  });
  expect(await visitSources(db, lin, "mei")).toEqual([]);
  const second = await mutate(db, mei, "mei", "second", {
    ...review,
    date: "2026-11-13",
    revision: 2,
  });
  expect(await read()).toEqual([{ decision: second.id, date: "2026-11-13" }]);
  await mutate(db, mei, "mei", "withdraw", {
    kind: "withdraw",
    document: id,
    revision: 3,
  });
  expect(await read()).toEqual([]);
});

it("rejects a relabeled summary on restore even without any proposed tasks", async () => {
  const { verifyVisitShares } = await import("../scripts/v2/verify-visits.mjs");
  const { db, mei, input, sqlite } = await setup();
  const { id } = await mutate(db, mei, "mei", "summary", {
    ...input,
    tasks: [],
  });
  const verify = () =>
    verifyVisitShares(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  expect(await verify()).toEqual({ summaries: 1, tasks: 0 });
  sqlite.run("UPDATE care_events SET kind='update' WHERE id=?", [id]);
  await expect(verify()).rejects.toThrow(/visit/i);
});
