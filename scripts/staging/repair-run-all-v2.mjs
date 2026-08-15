import { execFileSync } from "node:child_process";

const EXPECTED_RUN_ID = "0b08339f-44a8-40fc-a87c-70ff794b9557";
const args = process.argv.slice(2);
const runIdIndex = args.indexOf("--run-id");
const runId = runIdIndex >= 0 ? args[runIdIndex + 1] : undefined;
const apply = args.includes("--apply");

if (!runId) {
  throw new Error(
    "Usage: pnpm staging:repair-run-all --run-id <uuid> [--apply]",
  );
}
if (runId !== EXPECTED_RUN_ID) {
  throw new Error(
    "This staging recovery command is scoped to the approved run ID",
  );
}
if (!/^[0-9a-f-]{36}$/u.test(runId)) {
  throw new Error("Invalid run ID");
}

function query(command) {
  const output = execFileSync(
    "pnpm",
    [
      "exec",
      "wrangler",
      "d1",
      "execute",
      "DB",
      "--remote",
      "--env",
      "staging",
      "--config",
      "wrangler.jsonc",
      "--json",
      "--command",
      command,
    ],
    { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] },
  );
  return JSON.parse(output);
}

const escapedRunId = runId.replaceAll("'", "''");
const inspection = query(`
SELECT r.id, r.status, r.revision, r.orchestration_version,
       r.patient_snapshot_id, r.patient_snapshot_hash,
       c.id AS child_id, c.tool, c.job_id, c.status AS child_status,
       c.execution_attempt, c.payment_record_id,
       p.payment_status
FROM run_all_runs r
JOIN run_all_child_jobs c ON c.run_id = r.id
LEFT JOIN job_payment_records p ON p.id = c.payment_record_id
WHERE r.id = '${escapedRunId}'
ORDER BY c.created_at;
`);
const rows = inspection.flatMap((entry) => entry.results ?? []);
if (rows.length === 0) throw new Error("Staging run was not found");
const revision = rows[0].revision;
if (
  rows.some(
    (row) =>
      row.payment_status &&
      !["reserved", "free_trial", "free_admin", "completed"].includes(
        row.payment_status,
      ),
  )
) {
  throw new Error("Payment state is inconsistent; recovery is fail-closed");
}

const plan = {
  environment: "staging",
  mode: apply ? "apply" : "dry-run",
  runId,
  expectedRevision: revision,
  preserveCompletedRecommendation: true,
  resetUnfinishedAttemptsOnly: true,
  preserveJobAndPaymentIds: true,
  createPayments: false,
  children: rows.map((row) => ({
    tool: row.tool,
    jobId: row.job_id,
    status: row.child_status,
    paymentStatus: row.payment_status,
  })),
};
process.stdout.write(`${JSON.stringify(plan, null, 2)}\n`);
if (!apply) process.exit(0);

const nowSeconds = Math.floor(Date.now() / 1000);
const recoveryEventId = crypto.randomUUID();
const compareAndSwap = query(`
UPDATE run_all_runs
SET orchestration_version = 2, revision = revision + 1,
    patient_snapshot_id = COALESCE(patient_snapshot_id, (
      SELECT id FROM patient_context_snapshots
      WHERE patient_id = run_all_runs.patient_id
      ORDER BY generated_at DESC LIMIT 1
    )),
    patient_snapshot_hash = COALESCE(patient_snapshot_hash, (
      SELECT input_hash FROM patient_context_snapshots
      WHERE patient_id = run_all_runs.patient_id
      ORDER BY generated_at DESC LIMIT 1
    )),
    condition_label = COALESCE(condition_label, (
      SELECT primary_diagnosis FROM patient_profiles
      WHERE patient_id = run_all_runs.patient_id
    )),
    condition_key = COALESCE(condition_key, (
      SELECT lower(replace(trim(primary_diagnosis), ' ', '-'))
      FROM patient_profiles WHERE patient_id = run_all_runs.patient_id
    )),
    updated_at = ${nowSeconds}
WHERE id = '${escapedRunId}' AND revision = ${Number(revision)};
`);
const changed = compareAndSwap.reduce(
  (total, entry) => total + Number(entry.meta?.changes ?? 0),
  0,
);
if (changed !== 1) {
  throw new Error("Run changed since inspection; recovery was not applied");
}

const result = query(`
INSERT INTO run_all_events (
  event_id, run_id, worker, from_state, to_state, phase, source,
  sanitized_error_code, occurred_at, accepted_at
) VALUES (
  '${recoveryEventId}', '${escapedRunId}', 'manual-recovery',
  '${String(rows[0].status).replaceAll("'", "''")}',
  '${String(rows[0].status).replaceAll("'", "''")}',
  'pre-repair', 'manual-recovery', 'staging_targeted_recovery',
  ${nowSeconds}, ${nowSeconds}
);
INSERT OR IGNORE INTO run_all_child_dependencies (
  id, run_id, child_job_id, prerequisite_child_job_id, created_at
)
SELECT '${escapedRunId}:recommendation-analysis', '${escapedRunId}',
       analysis.id, recommendation.id, ${nowSeconds}
FROM run_all_child_jobs analysis, run_all_child_jobs recommendation
WHERE analysis.run_id = '${escapedRunId}'
  AND recommendation.run_id = '${escapedRunId}'
  AND analysis.tool = 'guidelineAnalysis'
  AND recommendation.tool = 'guidelineRecommendation';
INSERT OR IGNORE INTO run_all_child_dependencies (
  id, run_id, child_job_id, prerequisite_child_job_id, created_at
)
SELECT '${escapedRunId}:analysis-opinion', '${escapedRunId}',
       opinion.id, analysis.id, ${nowSeconds}
FROM run_all_child_jobs opinion, run_all_child_jobs analysis
WHERE opinion.run_id = '${escapedRunId}'
  AND analysis.run_id = '${escapedRunId}'
  AND opinion.tool = 'secondOpinion'
  AND analysis.tool = 'guidelineAnalysis';
UPDATE run_all_child_jobs
SET status = CASE
      WHEN tool = 'secondOpinion' THEN 'waiting'
      WHEN tool IN ('guidelineAnalysis', 'trials') THEN 'ready'
      ELSE status
    END,
    execution_attempt = CASE
      WHEN status IN ('completed', 'failed', 'skipped', 'canceled')
        THEN execution_attempt ELSE 0 END,
    next_attempt_at = NULL,
    sanitized_error_code = NULL,
    updated_at = ${nowSeconds}
WHERE run_id = '${escapedRunId}'
  AND tool IN ('guidelineAnalysis', 'secondOpinion', 'trials')
  AND status <> 'completed';
`);

process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
const verification = query(`
SELECT id, revision, orchestration_version, patient_snapshot_id,
       patient_snapshot_hash
FROM run_all_runs WHERE id = '${escapedRunId}';
`);
const verified = verification.flatMap((entry) => entry.results ?? [])[0];
if (
  !verified ||
  verified.revision !== Number(revision) + 1 ||
  verified.orchestration_version !== 2 ||
  !verified.patient_snapshot_id ||
  !verified.patient_snapshot_hash
) {
  throw new Error(
    "Run changed or required snapshot is missing; verify manually",
  );
}
