// This only runs against disposable copies made by restore-check.
import assert from "node:assert/strict";
import {
  assignedSources,
  inspectSource,
} from "../../app/lib/v2/attestation.server.ts";
import { mutate, readCase } from "../../app/lib/v2/care.server.ts";
import {
  acceptUpload,
  completeIngestion,
  readRecords,
} from "../../app/lib/v2/records.server.ts";
import { withReviewedSources } from "../../app/lib/v2/report-sources.server.ts";
import {
  applyCredential,
  reviewCredential,
} from "../../app/lib/v2/team.server.ts";
import { trialDigest } from "../../app/lib/v2/trial.server.ts";
import {
  appendDisposition,
  openTrialReview,
  recordTrialReview,
} from "../../app/lib/v2/trial-history.server.ts";
import { trialDiscussion } from "../../workers/workflows/report-preview.ts";
import { restoreActors } from "./restore-actors.mjs";
import { trialFixture } from "./trial-fixture.ts";
import { verifySourceShares } from "./verify-source-shares.mjs";

export async function seedTrialReview({ DB: db, R2: files }) {
  const [patient, reviewer, physician] = await restoreActors(db, [
    "patient",
    "reviewer",
    "physician",
  ]);
  const c = patient.id;
  const write = (actor, body) =>
    mutate(db, actor, c, crypto.randomUUID(), body);
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(c, c)
    .run();
  await db
    .prepare("INSERT INTO credential_reviewers VALUES(?)")
    .bind(reviewer.id)
    .run();
  const { id: invitation } = await write(patient, {
    kind: "invite",
    scope: "physician",
    recipient: physician.id + "@example.test",
  });
  const { id: grant } = await write(physician, { kind: "accept", invitation });
  await applyCredential(db, physician, "physician");
  const { id: credential } = await reviewCredential(
    db,
    reviewer,
    physician.id,
    true,
    "physician",
  );
  const note = {
    kind: "context",
    date: "2026-11-16",
    phase: "active",
    palliative: false,
    text: "Selected patient history",
    intent: "Sample intent",
  };
  const { id: entry } = await write(patient, note);
  await write(patient, { ...note, text: "Unselected patient history" });
  const ids = [];
  let snapshot;
  for (const quote of ["Fixture blue", "Fixture amber"]) {
    const file = new File(["Sample 2026-11-14\n" + quote], "fixture.txt", {
      type: "text/plain",
    });
    const { id: document } = await acceptUpload(
      db,
      files,
      patient,
      c,
      crypto.randomUUID(),
      file,
    );
    await completeIngestion(db, files, document);
    const { id: decision } = await write(patient, {
      kind: "review",
      document,
      revision: 1,
      date: "2026-11-14",
      quote,
    });
    const { id: assignment } = await write(patient, {
      kind: "shareSource",
      credential,
      previous: null,
      decision,
      grant,
      brief: { reviewed: true, history: [entry] },
    });
    await inspectSource(db, files, physician, c, assignment);
    await write(physician, {
      kind: "attest",
      assignment,
      reviewed: true,
      reply: `Reviewed sample · ${quote}`,
    });
    ids.push(assignment);
    snapshot = decision;
  }
  const rows = await withReviewedSources(
    db,
    physician,
    c,
    ids,
    async (sources) => sources,
  );
  assert(!JSON.stringify(rows).includes(entry));
  assert(!JSON.stringify(rows).includes("patient history"));
  assert(!JSON.stringify(rows).includes("Reviewed sample"));
  const { registry, input, frame } = trialFixture(rows, snapshot, c);
  const packet = { input, digest: await trialDigest(input, rows) };
  const job = { family: "trial", registry, frame, requested: "ar", packet };
  const store = () =>
    recordTrialReview(db, files, physician, c, "record", ids, job);
  const [review, replay] = await Promise.all([store(), store()]);
  assert.equal(review, replay);
  const writeChoice = (key, prior, code) =>
    appendDisposition(db, files, physician, c, key, {
      review,
      prior,
      code,
      reason: "site-unconfirmed",
    });
  const first = await writeChoice("first", null, "discuss");
  const race = await Promise.allSettled([
    writeChoice("second", first, "defer"),
    writeChoice("third", first, "request-evidence"),
  ]);
  assert.equal(race.filter((r) => r.status === "fulfilled").length, 1);
  assert.equal(race.find((r) => r.status === "rejected").reason.status, 409);
  const { digest, history } = await openTrialReview(
    db,
    files,
    physician,
    c,
    review,
  );
  return {
    patient,
    physician,
    grant,
    credential,
    review,
    digest,
    history,
    entry,
    rows,
  };
}

export async function verifyTrialCopy({ DB: db, R2: files }, saved) {
  const { patient, physician, grant, review } = saved;
  const c = patient.id;
  const report = () => trialDiscussion(db, files, physician, c, review);
  const checkPatientHistory = async (withdrawn) => {
    const { documents, snapshot } = await readRecords(db, patient, c);
    assert.equal(documents.length, saved.rows.length);
    assert(!JSON.stringify(snapshot).includes("Reviewed sample"));
    for (const [index, row] of saved.rows.entries()) {
      const source = documents.find((document) => document.id === row.document);
      const decision = source.history.find((item) => item.id === row.decision);
      assert.equal(decision.revision, row.revision);
      assert.equal(decision.replies.length, 1);
      const [reply] = decision.replies;
      assert.equal(reply.id, row.attestation);
      assert.equal(reply.author, physician.id);
      assert.equal(reply.text, `Reviewed sample · ${row.quote}`);
      if (index < withdrawn) {
        assert.equal(source.status, "withdrawn");
        assert.deepEqual(source.history[0].replies, []);
      } else assert.equal(source.decision, decision.id);
    }
  };
  await checkPatientHistory(0);
  const { digest, history } = await openTrialReview(
    db,
    files,
    physician,
    c,
    review,
  );
  assert.equal(digest, saved.digest);
  assert.deepEqual(history, saved.history);
  assert.equal(history.length, 2);
  const result = await report();
  assert.equal(new TextDecoder().decode(result.pdf.slice(0, 4)), "%PDF");
  assert.equal(result.language.reason, "trial-pdf-english-only");
  assert(result.lines.some((line) => line.includes("Fixture amber")));
  assert(result.lines.some((line) => line.includes("Discuss with team")));
  assert.equal(
    await db
      .prepare("SELECT count(*) n FROM ai_runs WHERE case_id=?")
      .bind(c)
      .first("n"),
    0,
  );
  assert.equal(
    await db
      .prepare(
        "SELECT count(*) n FROM ai_artifacts a JOIN ai_runs r ON r.id=a.run WHERE r.case_id=?",
      )
      .bind(c)
      .first("n"),
    0,
  );
  assert.equal(
    await db
      .prepare("SELECT count(*) n FROM credit_ledger WHERE payer IN (?,?)")
      .bind(c, physician.id)
      .first("n"),
    0,
  );
  const visible = async () =>
    (await readCase(db, physician, c)).plan.map((item) => item.id);
  assert.deepEqual(await visible(), [saved.entry]);
  assert(!result.lines.some((line) => line.includes("patient history")));
  assert(!result.lines.some((line) => line.includes("Reviewed sample")));
  await verifySourceShares(
    async (sql) => (await db.prepare(sql).all()).results,
  );
  await mutate(db, patient, c, "revoke", { kind: "revoke", grant });
  await assert.rejects(report(), { status: 404 });
  await assert.rejects(visible(), { status: 404 });
  await checkPatientHistory(0);
  // Rejoining does not recover the previous selections. Each source must
  // be shared again, and withdrawing only one retains the other selection.
  const write = (actor, input) =>
    mutate(db, actor, c, crypto.randomUUID(), input);
  const { id: invitation } = await write(patient, {
    kind: "invite",
    scope: "physician",
    recipient: physician.id + "@example.test",
  });
  const next = await write(physician, { kind: "accept", invitation });
  assert.deepEqual(await visible(), []);
  const selections = saved.rows.map((row) => ({
    kind: "shareSource",
    credential: saved.credential,
    previous: null,
    decision: row.decision,
    grant: next.id,
    brief: { reviewed: true, history: [saved.entry] },
  }));
  const [first] = await Promise.all(
    selections.map((input) => write(patient, input)),
  );
  assert.deepEqual(await visible(), [saved.entry]);
  const renewed = await assignedSources(db, physician, c);
  assert.equal(renewed.length, 2);
  assert(
    renewed.every((item) => item.inspected === null && item.reply === null),
  );
  const stop = { kind: "stopSource", assignment: first.id, confirmed: true };
  const race = async (input) => {
    const results = await Promise.allSettled([
      write(patient, input),
      write(patient, input),
    ]);
    assert.equal(results.filter((r) => r.status === "fulfilled").length, 1);
    assert.equal(
      results.find((r) => r.status === "rejected").reason.status,
      409,
    );
  };
  await race(stop);
  assert.deepEqual(await visible(), [saved.entry]);
  await assert.rejects(write(patient, selections[0]), { status: 409 });
  await race({ ...selections[0], previous: first.id });
  await assert.rejects(write(patient, stop), { status: 409 });
  console.log(
    "Concurrent source stops and replacements preserved independent treatment access",
  );
  for (const [index, row] of saved.rows.entries()) {
    await write(patient, {
      kind: "withdraw",
      document: row.document,
      revision: row.revision,
    });
    assert.deepEqual(await visible(), index === 0 ? [saved.entry] : []);
    await checkPatientHistory(index + 1);
  }
  console.log(
    "Two restored replies matched their source versions through withdrawal and stayed outside new grants and report inputs",
  );
  await verifySourceShares(
    async (sql) => (await db.prepare(sql).all()).results,
  );
  console.log(
    "Restored overlapping treatment selections, report isolation, fresh grant and last-source removal passed",
  );
  assert.deepEqual(
    (await db.prepare("PRAGMA foreign_key_check").all()).results,
    [],
  );
  console.log(
    "Cold trial review copy verified, including two dispositions, concurrent edit, PDF fallback and revocation",
  );
}
