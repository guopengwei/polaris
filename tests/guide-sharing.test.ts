// @vitest-environment node
import { expect, it } from "vitest";
import {
  creditFixture,
  downloadPdf,
  insights,
  runGuide,
} from "~/lib/v2/analysis.server";
import { mutate, resolveCaseAccess } from "~/lib/v2/care.server";
import { reconcileErasure, requestErasure } from "~/lib/v2/erasure.server";
import {
  guideReaders,
  sharedGuides,
  verifyGuideAccess,
} from "~/lib/v2/guide-sharing.server";
import { changeFor, hintFor } from "~/lib/v2/live.server";
import { applyCredential, reviewCredential } from "~/lib/v2/team.server";
import { verifyGuideShares } from "../scripts/v2/verify-guide-shares.mjs";
import { reportCase } from "./mocks/v2-reports";

async function setup() {
  const f = await reportCase();
  const { db, mei, nora, storage } = f;
  const first = await f.share("Shared text.");
  const access = await resolveCaseAccess(db, nora, "mei");
  if (!access?.credential) throw new Error("No physician");
  await creditFixture(db, mei, "event", "payment");
  const run = await mutate(db, mei, "mei", "run", {
    kind: "guide",
    snapshot: first.decision,
    language: "en",
    version: "simulation-v1",
    price: 1,
  });
  await runGuide(db, run.id, storage);
  const patient = () => guideReaders(db, mei, "mei");
  const read = (artifact?: string) => sharedGuides(db, nora, "mei", artifact);
  const [reader] = await patient();
  if (!reader) throw new Error("No reader");
  const input = {
    kind: "shareGuide" as const,
    artifact: reader.artifact,
    grant: f.grant,
    credential: access.credential,
    assignments: [first.assignment],
    previous: null,
    reviewed: true as const,
  };
  const write = (key: string, command: Parameters<typeof mutate>[4]) =>
    mutate(db, mei, "mei", key, command);
  return {
    ...f,
    first,
    read,
    write,
    input,
    patient,
    ref: { ...access, actor: nora, caseId: "mei" },
  };
}

it("sends one reviewed edition, never an automatic replacement, wallet, private omissions or derivatives", async () => {
  const {
    db,
    mei,
    nora,
    first,
    input,
    read,
    write,
    share,
    storage,
    patient,
    ref,
  } = await setup();
  expect(await read()).toEqual([]);
  await expect(read(input.artifact)).rejects.toMatchObject({ status: 404 });
  await expect(mutate(db, nora, "mei", "wrong", input)).rejects.toMatchObject({
    status: 403,
  });
  const receipt = await write("one-copy", input);
  expect(await write("one-copy", input)).toEqual(receipt);
  await expect(write("duplicate", input)).rejects.toMatchObject({
    status: 409,
  });
  expect(await hintFor(db, ref, changeFor(input, receipt.id, mei.id))).toBe(
    "refresh",
  );
  const old = await read(input.artifact);
  expect(old).toMatchObject([
    {
      artifact: input.artifact,
      citations: [{ assignment: first.assignment, quote: first.quote }],
    },
  ]);
  const wire = JSON.stringify(old);
  for (const key of [
    first.decision,
    first.document,
    "omitted",
    "payer",
    "price",
    "available",
    "translations",
    "snapshot",
    "pdf",
    "historical",
  ])
    expect(wire).not.toContain(key);
  await expect(
    downloadPdf(db, storage, nora, "mei", input.artifact),
  ).rejects.toMatchObject({ status: 404 });
  const second = await share("Different source.");
  const job = (await insights(db, mei, "mei")).runs.find(
    (r) => r.state === "reserved",
  );
  if (!job) throw new Error("No refresh");
  await runGuide(db, job.id, storage);
  expect(await read()).toEqual(old);
  const next = (await patient()).find((r) => r.artifact !== input.artifact);
  if (!next) throw new Error("No replacement");
  expect(next.assignments).toContain(second.assignment);
  await expect(
    write("partial", { ...input, artifact: next.artifact }),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    write("swapped", {
      ...input,
      artifact: next.artifact,
      assignments: [...next.assignments].reverse(),
    }),
  ).rejects.toMatchObject({ status: 409 });
  await write("new", {
    ...input,
    artifact: next.artifact,
    assignments: next.assignments,
  });
  expect(await read()).toHaveLength(2);
  expect(await read(input.artifact)).toEqual(old);
  await write("narrow", {
    kind: "stopSource",
    assignment: second.assignment,
    confirmed: true,
  });
  expect(await read()).toEqual(old);
  await expect(read(next.artifact)).rejects.toMatchObject({ status: 404 });
  expect((await insights(db, mei, "mei")).available).toBe(0);
});

it("invalidates in-flight copies and stale selections on stop, source replacement and renewed credentials", async () => {
  const { db, mei, nora, reviewer, first, input, read, patient, write, ref } =
    await setup();
  const original = await write("share", input);
  const before = await read();
  await verifyGuideAccess(db, ref.actor, "mei", before);
  const stop = {
    kind: "stopGuide",
    share: original.id,
    confirmed: true,
  } as const;
  const ended = await write("stop", stop);
  expect(await write("stop", stop)).toEqual(ended);
  await expect(
    verifyGuideAccess(db, nora, "mei", before),
  ).rejects.toMatchObject({ status: 404 });
  expect(await read()).toEqual([]);
  expect(await hintFor(db, ref, changeFor(input, original.id, mei.id))).toBe(
    "skip",
  );
  expect(await hintFor(db, ref, changeFor(stop, ended.id, mei.id))).toBe(
    "refresh",
  );
  await expect(write("late", input)).rejects.toMatchObject({ status: 409 });
  const again = { ...input, previous: original.id };
  const newer = await write("again", again);
  await expect(write("stale-stop", stop)).rejects.toMatchObject({
    status: 409,
  });
  expect(await read()).toHaveLength(1);
  await write("remove", {
    kind: "stopSource",
    assignment: first.assignment,
    confirmed: true,
  });
  expect(await read()).toEqual([]);
  expect(await patient()).toEqual([]);
  const fresh = await write("replace", {
    kind: "shareSource",
    credential: input.credential,
    decision: first.decision,
    grant: input.grant,
    previous: first.assignment,
  });
  expect(await read()).toEqual([]);
  const renewed = { ...input, previous: newer.id };
  await expect(write("stale", renewed)).rejects.toMatchObject({ status: 409 });
  await write("new", { ...renewed, assignments: [fresh.id] });
  expect(await read()).toHaveLength(1);
  await applyCredential(db, nora, "physician");
  await reviewCredential(db, reviewer, nora.id, true, "physician");
  expect(await read()).toEqual([]);
  expect(await hintFor(db, ref, null)).toBe("close");
});

it("verifies the exact assignments and stop chain after withdrawal, then erases the copies", async () => {
  const { write, input, read, first, sqlite, db, mei, storage } = await setup();
  const audit = () =>
    verifyGuideShares(
      async (sql: string) => (await db.prepare(sql).all()).results,
    );
  const original = await write("initial", input);
  await write("closed", {
    kind: "stopGuide",
    share: original.id,
    confirmed: true,
  });
  await write("renewed", { ...input, previous: original.id });
  expect(await audit()).toEqual({ copies: 2, stops: 1 });
  for (const damage of [
    "DROP TRIGGER immutable_guide_share; UPDATE guide_shares SET previous=NULL",
    "DROP TRIGGER immutable_guide_share; UPDATE guide_shares SET assignments=json_array('unknown')",
    "DROP TRIGGER fixed_guide_stop; UPDATE guide_shares SET stopped=NULL",
    "DELETE FROM guide_shares WHERE previous IS NOT NULL",
  ]) {
    sqlite.run("SAVEPOINT intact; " + damage);
    await expect(audit()).rejects.toThrow(/guide/i);
    sqlite.run("ROLLBACK TO intact; RELEASE intact");
  }
  await write("withdrawn", {
    kind: "withdraw",
    document: first.document,
    revision: 2,
  });
  expect(await read()).toEqual([]);
  expect(await audit()).toEqual({ copies: 2, stops: 1 });
  await requestErasure(db, mei, "mei");
  const clear = () => reconcileErasure(db, storage, "mei");
  expect(await clear()).toBe("held");
  expect(await audit()).toEqual({ copies: 2, stops: 1 });
  sqlite.run("UPDATE case_erasure SET state='cleared'");
  expect(await clear()).toBe("pending");
  expect(await clear()).toBe("verified");
  expect(await audit()).toEqual({ copies: 0, stops: 0 });
});

it("isolates the same source across two physicians, another case and a fresh grant", async () => {
  const {
    db,
    sqlite,
    mei,
    kai,
    lin,
    reviewer,
    nora,
    write,
    input,
    patient,
    first,
    read,
  } = await setup();
  const assign = async (actor: typeof lin, credential: string) => {
    const invite = await write(actor.id + "-invite", {
      kind: "invite",
      recipient: actor.id + "@example.test",
      scope: "physician",
    });
    const { id: grant } = await mutate(db, actor, "mei", "join", {
      kind: "accept",
      invitation: invite.id,
    });
    const source = await write(actor.id + "-source", {
      kind: "shareSource",
      grant,
      credential,
      decision: first.decision,
      previous: null,
    });
    return { ...input, grant, credential, assignments: [source.id] };
  };
  await applyCredential(db, lin, "physician");
  const approval = await reviewCredential(
    db,
    reviewer,
    lin.id,
    true,
    "physician",
  );
  const other = await assign(lin, approval.id);
  const access = await resolveCaseAccess(db, lin, "mei");
  if (!access) throw new Error("No second physician");
  const ref = { actor: lin, caseId: "mei", ...access };
  await expect(
    mutate(db, kai, "kai", "wrong-case", input),
  ).rejects.toMatchObject({ status: 409 });
  await expect(
    write("mixed", { ...input, assignments: other.assignments }),
  ).rejects.toMatchObject({ status: 409 });
  const receipt = await write("review", input);
  expect(await hintFor(db, ref, changeFor(input, receipt.id, mei.id))).toBe(
    "skip",
  );
  await expect(
    sharedGuides(db, lin, "mei", input.artifact),
  ).rejects.toMatchObject({ status: 404 });
  await expect(
    sharedGuides(db, nora, "kai", input.artifact),
  ).rejects.toMatchObject({ status: 404 });
  const stop = {
    kind: "stopGuide",
    share: receipt.id,
    confirmed: true,
  } as const;
  await expect(
    mutate(db, kai, "kai", "stop-other", stop),
  ).rejects.toMatchObject({ status: 409 });
  await write("other", other);
  expect(await sharedGuides(db, lin, "mei")).toHaveLength(1);
  sqlite.run("UPDATE user SET emailVerified=0 WHERE id='lin'");
  expect((await patient()).map((r) => r.recipient)).toEqual([input.grant]);
  expect(await hintFor(db, ref, null)).toBe("close");
  sqlite.run("UPDATE user SET emailVerified=1 WHERE id='lin'");
  await expect(sharedGuides(db, lin, "mei")).rejects.toMatchObject({
    status: 404,
  });
  expect(await read()).toHaveLength(1);
  await write("remove-grant", { kind: "revoke", grant: input.grant });
  await assign(nora, input.credential);
  expect(await read()).toEqual([]);
  await expect(write("late-review", input)).rejects.toMatchObject({
    status: 409,
  });
});
