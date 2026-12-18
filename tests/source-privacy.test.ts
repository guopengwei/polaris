// @vitest-environment node
import { expect, it } from "vitest";
import { assignedSources, inspectSource } from "~/lib/v2/attestation.server";
import { mutate, readCase, resolveCaseAccess } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { readRecords } from "~/lib/v2/records.server";
import { withReviewedSources } from "~/lib/v2/report-sources.server";
import { applyCredential, reviewCredential } from "~/lib/v2/team.server";
import { assignedWork } from "~/lib/v2/work.server";
import { verifySourceShares } from "../scripts/v2/verify-source-shares.mjs";
import { reportCase } from "./mocks/v2-reports";

async function setup() {
  const f = await reportCase();
  const { db, nora, mei, grant } = f;
  const access = await resolveCaseAccess(db, nora, "mei");
  if (!access?.credential) throw new Error("Missing approval");
  const first = await f.share("First note.");
  const stop = {
    kind: "stopSource",
    assignment: first.assignment,
    confirmed: true,
  } as const;
  const again = {
    kind: "shareSource",
    decision: first.decision,
    grant,
    credential: access.credential,
    previous: first.assignment,
  } as const;
  const write = (key: string, input: Parameters<typeof mutate>[4]) =>
    mutate(db, mei, "mei", key, input);
  const audit = () =>
    verifySourceShares(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  const ref = { actor: nora, caseId: "mei", ...access };
  return { ...f, first, stop, again, write, audit, ref };
}
it("ends only the selected assignment and blocks stale inspection, replies, drafts and hints", async () => {
  const {
    db,
    nora,
    mei,
    kai,
    storage,
    share,
    first,
    stop,
    again,
    write,
    audit,
    ref,
  } = await setup();
  const second = await share("Second note.");
  const records = () => readRecords(db, mei, "mei");
  const before = await records();
  await inspectSource(db, storage, nora, "mei", first.assignment);
  await expect(mutate(db, nora, "mei", "never", stop)).rejects.toMatchObject({
    status: 403,
  });
  await expect(mutate(db, kai, "kai", "wrong", stop)).rejects.toMatchObject({
    status: 409,
  });
  const result = await write("stop", stop);
  expect(await write("stop", stop)).toEqual(result);
  await expect(write("stale", stop)).rejects.toMatchObject({ status: 409 });
  expect(await hintFor(db, ref, changeFor(stop, result.id, mei.id))).toBe(
    "refresh",
  );
  expect(await assignedSources(db, nora, "mei")).toMatchObject([
    { id: second.assignment },
  ]);
  expect(await assignedWork(db, nora)).toMatchObject([
    { target: second.assignment },
  ]);
  await expect(
    inspectSource(db, storage, nora, "mei", first.assignment),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    mutate(db, nora, "mei", "reply", {
      kind: "attest",
      assignment: first.assignment,
      reviewed: true,
      reply: "Too late",
    }),
  ).rejects.toMatchObject({ status: 404 });
  expect((await records()).snapshot).toEqual(before.snapshot);
  const stale = { ...again, previous: null };
  await expect(write("replay", stale)).rejects.toMatchObject({ status: 409 });
  const sample = await write("again", again);
  expect(sample.id).not.toBe(first.assignment);
  expect(
    (await assignedSources(db, nora, "mei")).find((a) => a.id === sample.id),
  ).toMatchObject({ inspected: null, brief: null, reply: null });
  await expect(write("late-stop", stop)).rejects.toMatchObject({ status: 409 });
  expect(await write("stop", stop)).toEqual(result);
  await write("stop-new", { ...stop, assignment: sample.id });
  expect(
    await hintFor(
      db,
      ref,
      changeFor(
        { kind: "withdraw", document: first.document, revision: 2 },
        "x",
        mei.id,
      ),
    ),
  ).toBe("skip");
  await audit();
});

it("withholds an in-flight professional output but keeps the accepted source and patient reply", async () => {
  const { db, nora, mei, first, stop, write } = await setup();
  await first.attest();
  const reviewed = () =>
    withReviewedSources(db, nora, "mei", [first.assignment], async () => true);
  expect(await reviewed()).toBe(true);
  await expect(
    withReviewedSources(db, nora, "mei", [first.assignment], async () => {
      await write("closed", stop);
      return "must not escape";
    }),
  ).rejects.toMatchObject({ status: 404 });
  await expect(reviewed()).rejects.toMatchObject({ status: 404 });
  expect(
    (await readRecords(db, mei, "mei")).documents.find(
      (d) => d.id === first.document,
    ),
  ).toMatchObject({
    history: [{ id: first.decision, replies: [{ text: "Sample review." }] }],
    status: "accepted",
  });
});

it("fences the previous credential and checks the treatment selection and stop receipt on restore", async () => {
  const { db, nora, reviewer, sqlite, first, stop, again, write, audit } =
    await setup();
  await write("stop", stop);
  const note = await write("context", {
    kind: "context",
    text: "Selected",
    date: "2026-12-16",
    phase: "active",
    intent: "Sample",
    palliative: false,
  });
  const current = await write("again", {
    ...again,
    brief: { reviewed: true, history: [note.id], question: "Sample?" },
  });
  expect((await readCase(db, nora, "mei")).plan).toHaveLength(1);
  const end = await write("remove", { ...stop, assignment: current.id });
  expect((await readCase(db, nora, "mei")).plan).toEqual([]);
  await applyCredential(db, nora, "physician");
  await reviewCredential(db, reviewer, nora.id, true, "physician");
  await expect(
    write("renewal", { ...again, previous: null }),
  ).rejects.toMatchObject({ status: 409 });
  await audit();
  expect(() =>
    sqlite.run("UPDATE source_assignments SET stopped=NULL WHERE id=?", [
      first.assignment,
    ]),
  ).toThrow();
  sqlite.run("UPDATE care_events SET digest='altered' WHERE id=?", [end.id]);
  await expect(audit()).rejects.toThrow(/source/);
});

it("rejects bytes read from storage during a stop and discards delayed share hints", async () => {
  const { db, nora, mei, storage, write, first, again, stop, ref } =
    await setup();
  const delivery = changeFor(
    { ...again, previous: null },
    first.assignment,
    mei.id,
  );
  expect(await hintFor(db, ref, delivery)).toBe("refresh");
  const get = storage.get.bind(storage);
  storage.get = (async (key: string) => {
    const bytes = await get(key);
    await write("during-read", stop);
    return bytes;
  }) as R2Bucket["get"];
  await expect(
    inspectSource(db, storage, nora, "mei", first.assignment),
  ).rejects.toMatchObject({ status: 404 });
  expect(await hintFor(db, ref, delivery)).toBe("skip");
  const patient = await readRecords(db, mei, "mei");
  expect(
    patient.documents.find((row) => row.id === first.document)?.shares,
  ).toMatchObject([
    { id: first.assignment, stopped: expect.any(String), brief: null },
  ]);
  expect(
    await db
      .prepare("SELECT inspected FROM source_assignments WHERE id=?")
      .bind(first.assignment)
      .first("inspected"),
  ).toBeNull();
});

it("rechecks the page assembled before a stop, including plan-only tabs", async () => {
  const { db, nora, stop, write, again } = await setup();
  const { verifyCaseView } = await import("~/lib/v2/attestation.server");
  const page = async () => ({
    ...(await readCase(db, nora, "mei")),
    assigned: await assignedSources(db, nora, "mei"),
  });
  const check = (view: Awaited<ReturnType<typeof page>>, planOnly = false) =>
    verifyCaseView(db, nora, "mei", {
      ...view,
      assigned: planOnly ? null : view.assigned,
    });
  const initial = await page();
  await check(initial);
  await write("stop-first", stop);
  await expect(check(initial)).rejects.toMatchObject({ status: 404 });
  const { id } = await write("note", {
    kind: "context",
    text: "Shared entry",
    date: "2026-12-16",
    phase: "active",
    intent: "Sample",
    palliative: false,
  });
  const next = await write("again", {
    ...again,
    brief: { reviewed: true, history: [id] },
  });
  const current = await page();
  expect(current.plan.map((item) => item.id)).toEqual([id]);
  await check(current, true);
  await expect(check(initial)).rejects.toMatchObject({ status: 404 });
  await write("stop-second", { ...stop, assignment: next.id });
  await expect(check(current, true)).rejects.toMatchObject({ status: 404 });
  await check(await page());
});

it("reconciles repeated inspections and a historical reply after correction", async () => {
  const { db, storage, nora, first, write, audit, sqlite } = await setup();
  await first.attest();
  await inspectSource(db, storage, nora, "mei", first.assignment);
  await write("correct", {
    kind: "review",
    document: first.document,
    revision: 2,
    date: "2026-11-15",
    quote: first.quote,
  });
  await audit();
  sqlite.run(`INSERT INTO care_events(id,case_id,actor,kind,request_key,digest)
 SELECT 'late',case_id,actor,kind,'late',digest FROM care_events WHERE kind='inspect' LIMIT 1`);
  await expect(audit()).rejects.toThrow(/inspection/);
});

it.each([
  "UPDATE source_assignments SET reply='different'",
  "UPDATE source_assignments SET reply=NULL,attested=NULL",
  "UPDATE source_assignments SET inspected=attested",
  "UPDATE care_events SET actor='mei' WHERE kind='attest'",
  "UPDATE care_events SET digest='wrong bytes' WHERE kind='inspect'",
  "UPDATE care_events SET recorded=0 WHERE kind='inspect'",
  "UPDATE care_events SET rowid=10000 WHERE kind='inspect'",
  "UPDATE care_events SET kind='unknown' WHERE kind='attest'",
  "INSERT INTO care_events(id,case_id,actor,kind,request_key,digest) SELECT 'late',case_id,actor,kind,'late',digest FROM care_events WHERE kind='inspect'",
])(
  "rejects a damaged physician review after a source stop (%s)",
  async (damage) => {
    const { first, write, stop, audit, sqlite } = await setup();
    await first.attest();
    await write("stop", stop);
    await audit();
    sqlite.run(damage);
    await expect(audit()).rejects.toThrow(/inspection|attestation/);
  },
);

it("shows every physician reply on its exact review, newest reply first even when shares arrived in reverse order", async () => {
  const { db, mei, nora, lin, kai, reviewer, first, storage, stop, write } =
    await setup();
  const patient = async () =>
    (await readRecords(db, mei, "mei")).documents.find(
      (d) => d.id === first.document,
    );
  const invite = await write("second-physician", {
    kind: "invite",
    recipient: "lin@example.test",
    scope: "physician",
  });
  const { id: grant } = await mutate(db, lin, "mei", "join", {
    kind: "accept",
    invitation: invite.id,
  });
  await applyCredential(db, lin, "physician");
  const { id: credential } = await reviewCredential(
    db,
    reviewer,
    lin.id,
    true,
    "physician",
  );
  const { id: assignment } = await write("also-share", {
    kind: "shareSource",
    grant,
    credential,
    decision: first.decision,
    previous: null,
  });
  await inspectSource(db, storage, lin, "mei", assignment);
  const response = {
    kind: "attest",
    assignment,
    reviewed: true,
    reply: "Second reader.",
  } as const;
  const { id } = await mutate(db, lin, "mei", "response", response);
  await first.attest();
  await mutate(db, lin, "mei", "response", response);
  const replies = [
    { author: "nora", text: "Sample review.", recorded: expect.any(Number) },
    { id, author: "lin", text: response.reply, recorded: expect.any(Number) },
  ];
  expect((await patient())?.history).toMatchObject([
    { id: first.decision, replies },
  ]);
  expect((await patient())?.history[0]?.replies).toHaveLength(2);
  expect(JSON.stringify(await assignedSources(db, nora, "mei"))).not.toContain(
    response.reply,
  );
  expect(JSON.stringify(await assignedSources(db, lin, "mei"))).not.toContain(
    "Sample review.",
  );
  expect((await readRecords(db, kai, "kai")).documents).toEqual([]);
  await write("stop", stop);
  await write("remove", { kind: "revoke", grant });
  expect((await patient())?.history[0]?.replies).toMatchObject(replies);
  const corrected = await write("correct-date", {
    kind: "review",
    document: first.document,
    quote: first.quote,
    date: "2026-11-15",
    revision: 2,
  });
  expect((await patient())?.history).toMatchObject([
    { id: corrected.id, replies: [] },
    { id: first.decision, replies },
  ]);
  await write("withdraw", {
    kind: "withdraw",
    document: first.document,
    revision: 3,
  });
  expect((await patient())?.history).toMatchObject([
    { kind: "withdraw", replies: [] },
    { id: corrected.id, replies: [] },
    { id: first.decision, replies },
  ]);
  const state = await readRecords(db, mei, "mei");
  expect(JSON.stringify(state.snapshot)).not.toContain(response.reply);
  expect(JSON.stringify(state.snapshot)).not.toContain("Sample review.");
});

it("keeps reply bodies, authors and counts out of a helper's delegated review of the same report", async () => {
  const { confirmedManager } = await import("./mocks/care-space");
  const f = await setup();
  const { db, lin, first, write } = f;
  await first.attest();
  const grant = await confirmedManager(f);
  await write("delegate", {
    kind: "assignReview",
    grant,
    document: first.document,
    revision: 2,
  });
  const delegated = await readRecords(db, lin, "mei");
  expect(delegated.documents).toMatchObject([
    { id: first.document, history: [], shares: [] },
  ]);
  expect(JSON.stringify(delegated)).not.toMatch(/Sample review\.|nora|replies/);
});
