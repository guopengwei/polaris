import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tsImport } from "tsx/esm/api";
import { getPlatformProxy } from "wrangler";
import { pendingV2, schemaQuery, v2Journal } from "../db/v2-migrations.mjs";
import { fixtureInputs, recoveryFor } from "../release/v2-attestation.mjs";
import { v2Bindings, validateV2Configs } from "../release/v2-config.mjs";
import { fixtureOrigin, localState } from "./local-state.mjs";
import { verifyCircleStops, verifyKeepsakes } from "./verify-circle.mjs";
import { verifyDelegations } from "./verify-delegations.mjs";
import { verifyDelivery } from "./verify-delivery.mjs";
import { verifyEscalations } from "./verify-escalations.mjs";
import {
  verifyBackupHistory,
  verifyCheckIns,
  verifyEvidence,
  verifyStaffClosures,
} from "./verify-evidence.mjs";
import { verifyGuideLedger } from "./verify-guide-ledger.mjs";
import { verifyGuideShares } from "./verify-guide-shares.mjs";
import { verifyOperatorHistory } from "./verify-operator.mjs";
import { verifyPaymentLedger } from "./verify-payment-ledger.mjs";
import { verifyQuestions } from "./verify-questions.mjs";
import { verifySourceShares } from "./verify-source-shares.mjs";
import { verifyTaskHistory } from "./verify-task-history.mjs";
import { verifyVisitShares } from "./verify-visits.mjs";

// Local Miniflare only. The fixture must be offline while copying D1 and R2.
validateV2Configs();
if (await fetch(fixtureOrigin).catch(() => null))
  throw new Error("Stop the fixture Workers first");
const temp = mkdtempSync(".wrangler/v2-restore-");
const backup = temp + "/backup";
const restored = temp + "/restored";
const hash = (bytes) =>
  createHash("sha256").update(new Uint8Array(bytes)).digest("hex");
try {
  for (const directory of ["d1", "r2"])
    cpSync(localState() + "/v3/" + directory, backup + "/v3/" + directory, {
      recursive: true,
    });
  cpSync(backup, restored, { recursive: true });
  const { d1_databases, r2_buckets } = v2Bindings(
    "wrangler.v2.jsonc",
    "development",
  );
  const configPath = temp + "/wrangler.json";
  writeFileSync(
    configPath,
    JSON.stringify({
      name: "restore-test",
      compatibility_date: "2026-08-27",
      d1_databases,
      r2_buckets,
    }),
  );
  const { exerciseErasure, verifyErasureHistory } = await tsImport(
    "./erasure-drill.mjs",
    import.meta.url,
  );
  const { verifyProcessing, exerciseProcessing } = await tsImport(
    "./processing-drill.mjs",
    import.meta.url,
  );
  let trial;
  const proxy = await getPlatformProxy({
    configPath,
    persist: { path: restored + "/v3" },
    remoteBindings: false,
  });
  try {
    const { DB, R2 } = proxy.env;
    const all = async (sql) => (await DB.prepare(sql).all()).results;
    assert.deepEqual(await all("SELECT version FROM care_space_identity"), [
      { version: "polaris-v2" },
    ]);
    const history = (
      await all("SELECT name FROM d1_migrations ORDER BY id")
    ).map((r) => r.name);
    assert.deepEqual(history, v2Journal());
    const schema = await all(schemaQuery);
    assert.deepEqual(
      pendingV2(d1_databases[0].database_id, history, schema),
      [],
    );
    console.log("Verified restored schema definitions", schema.length);
    assert.deepEqual(await all("PRAGMA foreign_key_check"), []);
    assert.deepEqual(await all("PRAGMA quick_check"), [{ quick_check: "ok" }]);
    console.log(
      "Verified restored erasure history",
      await verifyErasureHistory(proxy.env),
    );
    assert.equal(
      (await all("SELECT id FROM care_cases WHERE patient='mei'")).length,
      1,
    );
    for (const table of [
      "symptom_checkins",
      "care_tasks",
      "care_grants",
      "plan_entries",
      "patient_snapshots",
      "ai_runs",
    ]) {
      assert.ok(
        (await all("SELECT id FROM " + table + " WHERE case_id='mei' LIMIT 1"))
          .length,
        table,
      );
    }
    console.log("Verified restored Circle stops", await verifyCircleStops(all));
    console.log(
      "Verified restored keepsake decisions",
      await verifyKeepsakes(all),
    );
    console.log(
      "Verified restored shared task history",
      await verifyTaskHistory(all),
    );
    console.log(
      "Verified restored staff closures",
      await verifyStaffClosures(all),
    );
    console.log(
      "Verified restored physician assignments",
      await verifySourceShares(all),
    );
    console.log(
      "Verified restored check-in receipts",
      await verifyCheckIns(all),
    );
    console.log(
      "Verified restored escalation history",
      await verifyEscalations(all),
    );
    const [state] = await all(
      "SELECT (SELECT count(*) FROM care_events) writes,(SELECT count(*) FROM care_escalations WHERE state<>'resolved') unresolved",
    );
    assert.equal(recoveryFor(state), "preserve-and-reconcile");
    const { verifyHelperHistory, runHelperRaces } = await tsImport(
      "./helper-drill.mjs",
      import.meta.url,
    );
    console.log(
      "Verified restored helper requests",
      await verifyHelperHistory(DB),
    );
    const { verifyCompanion } = await tsImport(
      "./verify-companion.mjs",
      import.meta.url,
    );
    console.log(
      "Verified restored companion receipts",
      await verifyCompanion(all),
    );
    const { verifyReviewLocations, verifyGuideCitations } = await tsImport(
      "./verify-review-locations.mjs",
      import.meta.url,
    );
    console.log(
      "Verified restored review locations",
      await verifyReviewLocations(DB),
    );
    console.log(
      "Verified historical guide citations",
      await verifyGuideCitations(DB),
    );
    console.log("Verified restored notice history", await verifyDelivery(all));
    console.log("Verified restored guide copies", await verifyGuideShares(all));
    console.log(
      "Verified restored fixture payments",
      await verifyPaymentLedger(all),
    );
    console.log("Verified restored guide ledger", await verifyGuideLedger(all));
    const { verifyDoseHistory, runDoseRaces } = await tsImport(
      "./dose-drill.mjs",
      import.meta.url,
    );
    console.log("Verified restored dose history", await verifyDoseHistory(DB));
    const { verifyPreferences, runPreferenceDrill } = await tsImport(
      "./preferences-drill.mjs",
      import.meta.url,
    );
    console.log(
      "Verified restored care preferences",
      await verifyPreferences(DB),
    );
    console.log(
      "Verified restored question history",
      await verifyQuestions(all),
    );
    const {
      verifyMembershipHistory,
      verifyInvitationHistory,
      runInvitationRaces,
    } = await tsImport("./invitation-drill.mjs", import.meta.url);
    console.log(
      "Verified restored membership receipts",
      await verifyMembershipHistory(DB),
    );
    console.log(
      "Verified restored invitation decisions",
      await verifyInvitationHistory(DB),
    );
    console.log(
      "Verified restored backup decisions",
      await verifyBackupHistory(all),
    );
    console.log(
      "Verified restored visit summaries and tasks",
      await verifyVisitShares(all),
    );
    console.log(
      "Verified restored Manage assignments",
      await verifyDelegations(all),
    );
    console.log(
      "Verified restored operator authorizations",
      await verifyOperatorHistory(all),
    );
    // The disposable browser run finishes with a transfer and an archive
    // reversal. Retain the audit trail without bringing back old access.
    if (process.env.POLARIS_V2_REHEARSAL) {
      assert.deepEqual(
        await all("SELECT archived FROM case_lifecycle WHERE case_id='mei'"),
        [{ archived: 0 }],
      );
      assert.deepEqual(
        await all(
          "SELECT id FROM care_grants WHERE case_id='mei' AND revoked IS NULL",
        ),
        [],
      );
      const attributed = await all(`SELECT e.actor FROM proxy_visits v
        JOIN care_events e ON e.id=v.id AND e.case_id=v.case_id
        JOIN proxy_terms t ON t.id=v.term AND t.case_id=v.case_id
        JOIN care_grants g ON g.id=t.grant_id AND g.member=e.actor
        JOIN proxy_terms next ON next.previous=t.id AND next.verified=t.ended
        JOIN care_events r ON r.id=next.verified AND r.actor='registrar'
        WHERE v.case_id='mei' AND e.actor='lin' AND g.revoked IS NOT NULL`);
      assert.ok(attributed.length);
      assert.deepEqual(await all("SELECT id FROM active_stewards"), []);
      assert.deepEqual(await all("SELECT id FROM shared_keepsakes"), []);
      assert.ok(
        (
          await all(
            "SELECT id FROM keepsake_audience WHERE case_id='mei' AND stopped IS NOT NULL LIMIT 1",
          )
        ).length,
      );
      console.log(
        "Reversed archive retained attribution and no active authority or shared keepsakes",
      );
    }
    console.log(
      "Recovery",
      recoveryFor(state),
      fixtureInputs().migrationDigest,
    );
    console.log(
      "Verified restored patient decisions and source dates",
      await verifyEvidence(all),
    );
    console.log(
      "Verified restored processing clocks",
      await verifyProcessing(DB),
    );
    const originals = await all("SELECT object_key,digest FROM care_documents");
    const reports = await all(
      "SELECT object_key,digest FROM artifact_pdfs WHERE state='ready'",
    );
    assert.ok(
      originals.length && reports.length,
      "Run the browser fixtures with fonts before checking recovery",
    );
    for (const file of [...originals, ...reports]) {
      const object = await R2.get(file.object_key);
      assert.ok(object);
      assert.equal(hash(await object.arrayBuffer()), file.digest);
    }
    // Earlier local revisions may have only D1 projections. Verify each
    // registered private output, including revisions no longer current.
    const extractions =
      await all(`SELECT case_id,id,digest,extracted,extraction_key object_key,extraction_digest checksum
      FROM care_documents WHERE (extraction_key IS NOT NULL OR extraction_digest IS NOT NULL)`);
    const payloads =
      await all(`SELECT r.case_id,a.id,a.run,a.payload_key object_key,a.payload_digest checksum,a.citations,r.contract,r.generation,r.snapshot,r.language
      FROM ai_artifacts a JOIN ai_runs r ON a.run=r.id WHERE (a.payload_key IS NOT NULL OR a.payload_digest IS NOT NULL)`);
    async function readJson(file, key) {
      assert.equal(file.object_key, key);
      const object = await R2.get(key);
      assert.ok(object);
      const bytes = await object.arrayBuffer();
      assert.equal(hash(bytes), file.checksum);
      return JSON.parse(new TextDecoder().decode(bytes));
    }
    for (const f of extractions) {
      const payload = await readJson(
        f,
        `cases/${f.case_id}/documents/${f.id}/${f.digest}/${f.checksum}/extraction`,
      );
      assert.ok(
        payload.document === f.id &&
          payload.digest === f.digest &&
          payload.revision === 1 &&
          payload.text === f.extracted &&
          Array.isArray(payload.rows),
        "Extraction mismatch",
      );
    }
    for (const f of payloads) {
      const payload = await readJson(
        f,
        `cases/${f.case_id}/artifacts/${f.id}/${f.checksum}/payload.json`,
      );
      assert.ok(
        payload.run === f.run &&
          payload.snapshot === f.snapshot &&
          payload.generation === f.generation &&
          payload.contract === f.contract &&
          payload.language === f.language &&
          JSON.stringify(payload.citations) ===
            JSON.stringify(JSON.parse(f.citations)),
        "Payload mismatch",
      );
    }
    console.log(
      "Verified restored extractions and guide payloads",
      extractions.length,
      payloads.length,
    );
    console.log(
      "Restored synthetic case with verified originals and PDFs",
      originals.length,
      reports.length,
    );
    if (process.env.POLARIS_V2_REHEARSAL) {
      const { runBackupRaces } = await tsImport(
        "./backup-race.mjs",
        import.meta.url,
      );
      const { runVisitDrill } = await tsImport(
        "./visit-drill.mjs",
        import.meta.url,
      );
      const { runCredentialRaces, runStaffExpiry } = await tsImport(
        "./credential-race.mjs",
        import.meta.url,
      );
      const { exerciseDelivery } = await tsImport(
        "./delivery-drill.mjs",
        import.meta.url,
      );
      const { exercisePayments } = await tsImport(
        "./payment-drill.mjs",
        import.meta.url,
      );
      await exercisePayments(DB);
      await exerciseDelivery(DB);
      await exerciseProcessing(proxy.env);
      assert.deepEqual(await all(schemaQuery), schema);
      console.log("Verified unchanged schema after simulated timeouts");
      await runCredentialRaces(DB);
      await runStaffExpiry(DB);
      await runDoseRaces(DB);
      await runPreferenceDrill(DB);
      await runHelperRaces(DB);
      await runInvitationRaces(DB);
      await runBackupRaces(DB);
      await runVisitDrill(DB);
      const { runTaskRaces } = await tsImport(
        "./task-drill.mjs",
        import.meta.url,
      );
      await runTaskRaces(DB);
      const { runCircleDrill } = await tsImport(
        "./circle-drill.mjs",
        import.meta.url,
      );
      await runCircleDrill(DB);
      console.log(
        "Verified task receipts after local races",
        await verifyTaskHistory(all),
      );
      const { seedTrialReview, verifyTrialCopy } = await tsImport(
        "./trial-drill.mjs",
        import.meta.url,
      );
      trial = { saved: await seedTrialReview(proxy.env), verifyTrialCopy };
    }
  } finally {
    await proxy.dispose();
  }
  if (trial) {
    const disposable = temp + "/erasure";
    cpSync(backup, disposable, { recursive: true });
    await exerciseErasure(async (work) => {
      const local = await getPlatformProxy({
        configPath,
        persist: { path: disposable + "/v3" },
        remoteBindings: false,
      });
      try {
        return await work(local.env);
      } finally {
        await local.dispose();
      }
    });
    const copy = temp + "/trial";
    cpSync(restored, copy, { recursive: true });
    const cold = await getPlatformProxy({
      configPath,
      persist: { path: copy + "/v3" },
      remoteBindings: false,
    });
    try {
      await trial.verifyTrialCopy(cold.env, trial.saved);
    } finally {
      await cold.dispose();
    }
  }
} finally {
  rmSync(temp, { recursive: true, force: true });
}
