// @vitest-environment node
import { expect, it } from "vitest";
import { mutate, readCase } from "~/lib/v2/care.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { visitBrief } from "~/lib/v2/visit";
import { fixture } from "./mocks/care-space";

async function setup() {
  const f = await fixture();
  const { db, mei, lin, kai } = f;
  const log = (key: string, input: Parameters<typeof mutate>[4]) =>
    mutate(db, mei, "mei", key, input);
  async function grant(actor: typeof lin, key = actor.id) {
    const { id: invitation } = await log(key, {
      kind: "invite",
      recipient: actor.id + "@example.test",
      scope: "view",
    });
    return (await mutate(db, actor, "mei", key, { kind: "accept", invitation }))
      .id;
  }
  const selected = await grant(lin);
  const excluded = await grant(kai);
  const text = "Could we meet after dinner?";
  const { id: question } = await log("ask", { kind: "question", text });
  await log("second", { kind: "question", text: "Private details" });
  await log("visit", {
    kind: "visit",
    text: "Private visit",
    zone: "UTC",
    at: new Date(Date.now() + 86400000).toISOString(),
  });
  const share = {
    kind: "shareQuestion",
    question,
    text,
    recipients: [selected],
    reviewed: true,
    confirmed: true,
  } as const;
  const mark = {
    kind: "question",
    text,
    asked: true,
    replaces: question,
  } as const;
  return {
    ...f,
    log,
    grant,
    mark,
    share: { ...share, recipients: [selected] },
    selected,
    excluded,
  };
}
it("retires only the selected question, preserves the original and fences conflicting revisions", async () => {
  const { db, mei, log, mark, share } = await setup();
  const questions = async () =>
    visitBrief(
      (await readCase(db, mei, "mei")).plan,
      Date.now(),
    )?.questions.map((q) => q.text);
  expect(await questions()).toEqual(["Private details", mark.text]);
  await expect(
    log("alter", { ...mark, text: "Changed" }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    log("nochange", { ...mark, asked: false }),
  ).rejects.toMatchObject({ status: 409 });
  const results = await Promise.allSettled([
    log("left", mark),
    log("right", mark),
  ]);
  expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(1);
  expect(await questions()).toEqual(["Private details"]);
  const saved = results.find((r) => r.status === "fulfilled")?.value;
  if (!saved) throw new Error("No winning revision");
  await expect(log("stale", share)).rejects.toMatchObject({ status: 409 });
  await expect(
    log("asked", { ...share, question: saved.id }),
  ).rejects.toMatchObject({ status: 409 });
  await log("again", { ...mark, replaces: saved.id, asked: false });
  expect(await questions()).toEqual([mark.text, "Private details"]);
  expect(
    (await readCase(db, mei, "mei")).plan.filter(
      (r) => r.entry.kind === "question",
    ),
  ).toHaveLength(4);
});
it("posts one exact copy only to reviewed grants and keeps private changes out of live hints", async () => {
  const { db, mei, lin, kai, log, share, mark, selected, excluded, grant } =
    await setup();
  const [a, b] = await Promise.all([log("send", share), log("send", share)]);
  expect(a).toEqual(b);
  expect((await readCase(db, mei, "mei")).updates).toMatchObject([
    { id: a.id, question: share.question },
  ]);
  const helper = await readCase(db, lin, "mei");
  expect(helper.updates).toMatchObject([{ text: mark.text }]);
  expect(helper.plan).toEqual([]);
  expect(JSON.stringify(helper)).not.toContain(share.question);
  expect(JSON.stringify(helper)).not.toContain("Private details");
  expect((await readCase(db, kai, "mei")).updates).toEqual([]);
  const change = changeFor(share, a.id, mei.id);
  const ref = {
    actor: lin,
    grant: selected,
    scope: "view" as const,
    caseId: "mei",
  };
  expect(await hintFor(db, ref, change)).toBe("refresh");
  expect(
    await hintFor(db, { ...ref, actor: kai, grant: excluded }, change),
  ).toBe("skip");
  const status = await log("done", mark);
  expect(await hintFor(db, ref, changeFor(mark, status.id, mei.id))).toBe(
    "skip",
  );
  expect((await readCase(db, lin, "mei")).updates).toEqual(helper.updates);
  await log("stop", { kind: "revoke", grant: selected });
  await grant(lin, "fresh");
  expect((await readCase(db, lin, "mei")).updates).toEqual([]);
});
it("rejects altered text, incomplete review, foreign cases and a stale last recipient atomically", async () => {
  const { db, lin, kai, log, share, excluded } = await setup();
  const foreign = await mutate(db, kai, "kai", "foreign", {
    kind: "question",
    text: share.text,
  });
  await expect(mutate(db, lin, "mei", "wrong", share)).rejects.toMatchObject({
    status: 403,
  });
  await expect(
    log("forged", { ...share, text: "altered" }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    log("other", { ...share, question: foreign.id }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    log("missing", { ...share, confirmed: false as true }),
  ).rejects.toMatchObject({ status: 400 });
  const text = "I cannot breathe";
  const { id: urgent } = await log("urgent", { kind: "question", text });
  await expect(
    log("urgent-copy", { ...share, question: urgent, text }),
  ).rejects.toMatchObject({ status: 400 });
  await log("remove", { kind: "revoke", grant: excluded });
  await expect(
    log("mixed", { ...share, recipients: [...share.recipients, excluded] }),
  ).rejects.toMatchObject({ status: 409 });
  expect(
    await db
      .prepare("SELECT count(*) n FROM care_events WHERE kind='shareQuestion'")
      .first("n"),
  ).toBe(0);
  expect((await readCase(db, lin, "mei")).updates).toEqual([]);
});

it("checks restored question versions, text, readers and receipt links and removes them at verified erasure", async () => {
  const { verifyQuestions } = await import(
    "../scripts/v2/verify-questions.mjs"
  );
  const { requestErasure, reconcileErasure } = await import(
    "~/lib/v2/erasure.server"
  );
  const { db, sqlite, mei, log, share, mark, selected, excluded } =
    await setup();
  const verify = () =>
    verifyQuestions(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  const { id } = await log("publish", share);
  const status = await log("done", mark);
  await log("stop", { kind: "revoke", grant: selected });
  expect(await verify()).toEqual({ questions: 2, revisions: 1, copies: 1 });
  for (const [sql, values] of [
    ["UPDATE circle_updates SET body='different' WHERE id=?", [id]],
    ["UPDATE circle_audience SET grant_id=? WHERE post=?", [excluded, id]],
    ["UPDATE question_copies SET question=? WHERE post=?", [status.id, id]],
    ["DELETE FROM question_copies WHERE post=?", [id]],
    ["UPDATE plan_entries SET replaces=NULL WHERE id=?", [status.id]],
    ["UPDATE care_events SET kind='update' WHERE id=?", [id]],
  ] as [string, string[]][]) {
    sqlite.run("SAVEPOINT tamper");
    sqlite.run(sql, values);
    await expect(verify()).rejects.toThrow(/question/i);
    sqlite.run("ROLLBACK TO tamper; RELEASE tamper");
  }
  await requestErasure(db, mei, "mei");
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  const storage = {
    list: async () => ({ objects: [], truncated: false }),
  } as unknown as R2Bucket;
  expect(await reconcileErasure(db, storage, "mei")).toBe("verified");
  expect(await verify()).toEqual({ questions: 0, revisions: 0, copies: 0 });
  expect(
    await db.prepare("SELECT count(*) n FROM question_copies").first("n"),
  ).toBe(0);
});
