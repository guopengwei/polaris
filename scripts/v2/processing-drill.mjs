import assert from "node:assert/strict";
import {
  creditFixture,
  insights,
  runGuide,
} from "../../app/lib/v2/analysis.server.ts";
import { mutate } from "../../app/lib/v2/care.server.ts";
import {
  acceptUpload,
  completeIngestion,
  downloadOriginal,
} from "../../app/lib/v2/records.server.ts";
import {
  reconcileProcessing,
  repairStarts,
} from "../../app/lib/v2/repair.server.ts";
import { expiredRequest } from "./expired-request.mjs";
import { restoreActors } from "./restore-actors.mjs";

// Read the original clocks, independent of the views used for scheduling.
export async function verifyProcessing(db) {
  const { results } = await db
    .prepare(`SELECT d.repair_count,d.timed_out,d.status state,e.recorded started,
 d.revision=1 AND d.extracted IS NULL AND d.extraction_key IS NULL AND d.extraction_digest IS NULL empty_result
 FROM care_documents d JOIN care_events e ON e.id=d.id AND e.case_id=d.case_id
 UNION ALL SELECT p.repair_count,p.timed_out,p.state,a.published,
 p.object_key IS NULL AND p.digest IS NULL FROM artifact_pdfs p JOIN ai_artifacts a ON a.id=p.artifact
 UNION ALL SELECT t.repair_count,t.timed_out,t.state,e.recorded,
 t.lines IS NULL AND t.generated IS NULL AND t.review IS NULL FROM guide_translations t
 JOIN care_events e ON e.id=t.id AND e.case_id=t.case_id`)
    .all();
  let timeouts = 0;
  for (const row of results) {
    if (!Number.isSafeInteger(row.repair_count) || row.repair_count < 0)
      throw new Error("Invalid processing counter");
    if (row.timed_out === null) continue;
    if (
      row.state !== "failed" ||
      row.empty_result !== 1 ||
      !Number.isSafeInteger(row.timed_out) ||
      row.timed_out < row.started + 900
    )
      throw new Error("Invalid processing timeout");
    timeouts++;
  }
  return { jobs: results.length, timeouts };
}

// Only called on a disposable D1/R2 copy after the restored data passes
// verification. Do not borrow a restored user's session or change their jobs.
export async function exerciseProcessing({ DB: db, R2: storage }) {
  const [patient] = await restoreActors(db, ["recovery"]);
  const caseId = patient.id;
  await db
    .prepare("INSERT INTO care_cases(id,patient) VALUES(?,?)")
    .bind(caseId, caseId)
    .run();
  const file = new File(
    ["Sample report on 2026-11-14. Test A: 7 units."],
    "report.txt",
    { type: "text/plain" },
  );
  const upload = (key) => acceptUpload(db, storage, patient, caseId, key, file);
  const { id: source } = await upload("sample");
  await completeIngestion(db, storage, source);
  const write = (key, input) => mutate(db, patient, caseId, key, input);
  const { id: snapshot } = await write("review", {
    kind: "review",
    document: source,
    revision: 1,
    date: "2026-11-14",
    quote: "Test A: 7 units.",
  });
  await creditFixture(db, patient, crypto.randomUUID(), crypto.randomUUID());
  const { id: run } = await write("guide", {
    kind: "guide",
    snapshot,
    price: 1,
    version: "simulation-v1",
    language: "en",
  });
  await runGuide(db, run, storage);
  const artifact = (await insights(db, patient, caseId)).runs[0].artifact;
  const { id: translation } = await write("translate", {
    kind: "translateGuide",
    artifact,
    language: "zh",
  });
  const targets = new Set([artifact, "translation-" + translation]);
  for (let i = 0; i < 23; i++) targets.add((await upload("next" + i)).id);

  // Model a document and an independent translation whose starts were lost
  // before the current tick. No update to an existing clock is needed.
  const { id: expired } = await expiredRequest(db, upload);
  const { id: late } = await expiredRequest(db, (key) =>
    write(key, {
      kind: "translateGuide",
      artifact,
      language: "ar",
    }),
  );
  const seen = new Set();
  const workflow = {
    createBatch: async (items) => {
      assert(items.length <= 10);
      for (const { id, params } of items) {
        assert.equal(id, params.id);
        assert(id !== expired && id !== "translation-" + late);
        if (targets.has(id)) seen.add(id);
      }
    },
  };
  const env = {
    DB: db,
    ANALYSIS_WORKFLOW: workflow,
    DOCUMENT_WORKFLOW: workflow,
    RENDER_WORKFLOW: workflow,
  };
  await Promise.all([repairStarts(env), repairStarts(env), repairStarts(env)]);
  assert.equal(seen.size, targets.size);
  await Promise.all([reconcileProcessing(db), reconcileProcessing(db)]);
  await completeIngestion(db, storage, expired);
  const result = await db
    .prepare(`SELECT d.timed_out IS NOT NULL AND t.timed_out IS NOT NULL ok
 FROM care_documents d,guide_translations t WHERE d.id=? AND t.id=?`)
    .bind(expired, late)
    .first("ok");
  assert.equal(result, 1);
  assert.equal(
    await (
      await downloadOriginal(db, storage, patient, caseId, expired)
    ).text(),
    await file.text(),
  );
  const state = await insights(db, patient, caseId);
  assert.equal(state.available, 0);
  assert.equal(state.runs[0].state, "published");
  assert.equal(state.runs[0].citations.length, 1);
  assert((await verifyProcessing(db)).timeouts >= 2);
  console.log(
    "Local D1 repair rotation reached 23 documents, a PDF and a translation and fenced two expired jobs",
  );
}
