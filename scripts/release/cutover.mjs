import { execFileSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { DEPLOYMENT_ORDER, parseJsonc } from "../deploy-all-workers.mjs";
import {
  assertRelease,
  assertRevision,
} from "../quality/check-required-gates.mjs";
import { canonical, verifySignedPayload } from "./manifest.mjs";
import { pendingMigrations } from "./migration-history.mjs";

const root = resolve(import.meta.dirname, "../..");
const config = (name) => parseJsonc(readFileSync(resolve(root, name), "utf8"));
const uuid = /^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/iu;
const same = (a, b) =>
  JSON.stringify(canonical(a)) === JSON.stringify(canonical(b));
const compatible = "0105_report_derivative_ownership.sql";

export function repositoryMigrations() {
  const names = readdirSync(resolve(root, "drizzle"))
    .filter((name) => name.endsWith(".sql"))
    .sort();
  const { entries } = JSON.parse(
    readFileSync(resolve(root, "drizzle/meta/_journal.json"), "utf8"),
  );
  if (
    names[104] !== "0104_release_repair.sql" ||
    names[105] !== compatible ||
    entries.length !== names.length ||
    entries.some(
      ({ idx, tag }, index) =>
        idx !== index ||
        names[index] !== `${tag}.sql` ||
        !tag.startsWith(`${String(index).padStart(4, "0")}_`),
    )
  )
    throw new Error("cutover_migration_journal_invalid");
  return names;
}

function targetArgs(environment) {
  if (environment === "staging") return ["--env", "staging"];
  if (environment === "production") return [];
  throw new Error("cutover_unknown_environment");
}

function wrangler(args, write = false) {
  // Never pass the drain evidence or its verification key to a subprocess.
  const {
    CUTOVER_RECEIPT,
    CUTOVER_SIGNING_KEY,
    RELEASE_MANIFEST_SIGNING_KEY,
    ...env
  } = process.env;
  return execFileSync("pnpm", ["exec", "wrangler", ...args], {
    cwd: root,
    encoding: "utf8",
    stdio: ["ignore", write ? "inherit" : "pipe", "inherit"],
    env,
  });
}

export function inventory(environment, run = wrangler) {
  const target = targetArgs(environment);
  const source = config("wrangler.jsonc");
  const db = (target.length ? source.env.staging : source).d1_databases.find(
    ({ binding }) => binding === "DB",
  );
  if (
    db?.migrations_dir !== "drizzle" ||
    db.migrations_table ||
    db.migrations_pattern ||
    !uuid.test(db.database_id)
  )
    throw new Error("cutover_binding_mismatch");
  const args = ["DB", "--remote", "--config", "wrangler.jsonc", ...target];
  const query = (sql) => {
    const result = JSON.parse(
      run(["d1", "execute", ...args, "--command", sql, "--json"]),
    );
    if (
      !Array.isArray(result) ||
      result.length !== 1 ||
      result[0]?.success !== true ||
      !Array.isArray(result[0].results)
    )
      throw new Error("cutover_d1_read_failed");
    return result[0].results;
  };
  const migrations = repositoryMigrations();
  const pending = () =>
    pendingMigrations(migrations, environment, db.database_id, query);
  const versions = () =>
    Object.fromEntries(
      DEPLOYMENT_ORDER.map((path) => {
        const { versions: active } = JSON.parse(
          run(["deployments", "status", "--json", "--config", path, ...target]),
        );
        if (
          !Array.isArray(active) ||
          active.length !== 1 ||
          active[0].percentage !== 100 ||
          !uuid.test(active[0].version_id)
        )
          throw new Error(`cutover_ambiguous_worker:${path}`);
        return [path, active[0].version_id];
      }),
    );
  return {
    databaseId: db.database_id,
    pending,
    versions,
    query,
    apply: () => run(["d1", "migrations", "apply", ...args], true),
  };
}

// Query only aggregate release metadata. A successful migration followed by a
// failed rollout must NOT turn the next attempt into an unguarded no-op.
export function hasQualifiedGraph(query, versions, gitSha) {
  const names = DEPLOYMENT_ORDER.map((path) => config(path).name);
  const matches = DEPLOYMENT_ORDER.map((path, index) => {
    if (!uuid.test(versions[path]) || !/^polaris-[a-z-]+$/.test(names[index]))
      throw new Error("cutover_worker_identity_invalid");
    return `(m.worker_name='${names[index]}' AND m.worker_version_id='${versions[path]}')`;
  });
  const watermark = repositoryMigrations().at(-1).slice(0, -4);
  const rows =
    query(`SELECT s.git_sha AS sha FROM release_sets s JOIN release_set_members m ON m.release_set_id=s.id
    WHERE s.runtime_mode='case_refresh' AND s.manifest_signature IS NOT NULL
      AND s.migration_high_water_mark='${watermark}' AND m.status='verified'
      AND (${matches.join(" OR ")}) GROUP BY s.id HAVING count(*)=${matches.length} LIMIT 2`);
  return (
    rows.length === 1 &&
    /^[a-f0-9]{40}$/u.test(rows[0].sha) &&
    (!gitSha || rows[0].sha === gitSha)
  );
}

function assertDrained(lane, environment, worker) {
  const source = config(`wrangler.${worker}.jsonc`);
  const queues = (environment === "staging" ? source.env.staging : source)
    .queues;
  const [consumer] = queues.consumers;
  if (
    !consumer?.queue ||
    (worker !== "exports" && !consumer.dead_letter_queue) ||
    queues.consumers.length !== 1 ||
    !same(lane, {
      queue: consumer.queue,
      deadLetterQueue: consumer.dead_letter_queue ?? null,
      producersPaused: true,
      consumersPaused: true,
      httpPaused: true,
      cronPaused: true,
      replayPaused: true,
      inFlight: 0,
      leases: 0,
      queued: 0,
      delayed: 0,
      deadLetters: 0,
    })
  )
    throw new Error(`cutover_not_drained:${worker}`);
}

export function assertDrainReceipt(receipt, key, expected, now) {
  if (!key || !receipt) throw new Error("cutover_drain_receipt_required");
  verifySignedPayload(receipt, key);
  const {
    caseRefresh,
    researchExports,
    pdf,
    observedAt,
    evidenceDigest,
    signature,
    manifestDigest,
    ...claims
  } = receipt;
  if (
    !Number.isSafeInteger(observedAt) ||
    observedAt > now ||
    now - observedAt > 900
  )
    throw new Error("cutover_drain_evidence_expired");
  if (
    !/^sha256:[a-f0-9]{64}$/u.test(evidenceDigest) ||
    !same(claims, {
      purpose: "polaris-writer-drain-v1",
      holdUntilGraphVerified: true,
      ...expected,
    })
  )
    throw new Error("cutover_drain_scope_mismatch");
  assertDrained(caseRefresh, expected.environment, "case-refresh");
  assertDrained(pdf, expected.environment, "pdf");
  assertDrained(researchExports, expected.environment, "exports");
}

// Use exactly the migration's read-only historical selection. Only counts
// leave D1. Never pass any migration write statement to the preflight.
const historicalPins = readFileSync(
  resolve(root, "drizzle/0104_release_repair.sql"),
  "utf8",
).match(/^WITH historical_review_pins AS \(\n {2}SELECT [^;]+?\n\)$/mu)?.[0];
if (!historicalPins) throw new Error("cutover_review_query_missing");

// After 0104, validate the persisted activation instead of re-inferring a
// pre-migration pin. Rollback selects a release at a new, legitimate revision.
const pinnedHistoricalReviews = `WITH historical_review_pins AS (
  SELECT r.id AS refresh_id, e.revision AS original_revision
  FROM case_refreshes r
  JOIN release_sets s ON s.id = r.release_set_id AND s.status = 'retired'
  JOIN release_activations a ON a.id = 'global' AND a.activated_at > r.created_at
    AND a.active_release_set_id <> r.release_set_id
  JOIN release_set_events e ON e.release_set_id = r.release_set_id
    AND e.event_type IN ('activated', 'rolled_back') AND e.occurred_at < r.created_at
    AND e.revision = r.activation_revision
    AND e.revision > 0 AND e.revision < a.revision
  WHERE r.status = 'waiting_for_review' AND r.initialized_revision = r.planning_revision
    AND NOT EXISTS (SELECT 1 FROM patient_analysis_state p WHERE p.refresh_id = r.id)
    AND NOT EXISTS (
      SELECT 1 FROM release_set_events other WHERE other.event_id <> e.event_id AND (
        other.revision = e.revision OR other.occurred_at = r.created_at
        OR (other.occurred_at < r.created_at AND
          (other.occurred_at >= e.occurred_at OR other.revision >= e.revision))
        OR (other.occurred_at > r.created_at AND other.revision <= e.revision)
      )
    )
    AND EXISTS (SELECT 1 FROM case_refresh_items i WHERE i.refresh_id = r.id)
    AND NOT EXISTS (
      SELECT 1 FROM case_refresh_items i WHERE i.refresh_id = r.id AND (
        i.status NOT IN ('blocked', 'completed', 'failed', 'review_required')
        OR NOT EXISTS (
          SELECT 1 FROM patient_analysis_state p
          JOIN case_refreshes newer ON newer.id = p.refresh_id
            AND newer.patient_id = r.patient_id AND newer.created_at > r.created_at
            AND newer.snapshot_id = p.snapshot_id AND newer.release_set_id = p.release_set_id
            AND newer.activation_revision > r.activation_revision
          JOIN case_refresh_items current_item ON current_item.id = p.refresh_item_id
            AND current_item.refresh_id = newer.id AND current_item.work_type = i.work_type
          WHERE p.patient_id = r.patient_id AND p.report_family = i.work_type
        )
      )
    )
)`;

function reviewDrainQuery(pins) {
  return `${pins}
SELECT
  (SELECT count(*) FROM analysis_admission_reservations WHERE state='active' AND lease_expires_at>unixepoch()) AS leases,
  (SELECT count(*) FROM campaign_export_jobs WHERE status IN ('queued','processing') OR lease_expires_at > unixepoch()) AS activeExports,
  (SELECT count(*) FROM llm_jobs WHERE refresh_item_id IS NOT NULL AND status IN ('queued','processing')) AS jobs,
  (SELECT count(*) FROM historical_review_pins) AS historicalReviews,
  (SELECT count(*) FROM case_refreshes r WHERE status IN ('planned','queued','running') OR
    (status='waiting_for_review' AND NOT EXISTS(SELECT 1 FROM patient_analysis_state p WHERE p.refresh_id=r.id)
      AND NOT EXISTS(SELECT 1 FROM historical_review_pins h WHERE h.refresh_id=r.id))) AS unsafeRefreshes,
  COALESCE((SELECT revision FROM release_activations WHERE id='global'),0) AS activationRevision`;
}

export const drainQuery = reviewDrainQuery(historicalPins);
export const pinnedDrainQuery = reviewDrainQuery(pinnedHistoricalReviews);

export function applyCutover(
  target,
  env,
  head,
  run = wrangler,
  now = () => Math.floor(Date.now() / 1000),
) {
  const direct = target === "production-direct";
  const environment = direct ? "production" : target;
  assertRelease(env.GITHUB_REF, head, env.VERIFIED_SHA);
  assertRevision(head, env.GITHUB_SHA);
  const requireDrain = target === "production";
  if (requireDrain) assertRevision(head, env.BROWSER_VERIFIED_SHA);
  if (
    ![env.GITHUB_RUN_ID, env.GITHUB_RUN_ATTEMPT].every((v) =>
      /^[1-9]\d*$/u.test(v),
    ) ||
    !/^[a-f\d]{32}$/iu.test(env.CLOUDFLARE_ACCOUNT_ID)
  )
    throw new Error("cutover_run_identity_required");
  const db = inventory(environment, run);
  const pending = db.pending();
  // Production schema changes always require the signed cutover.
  if (direct && pending.length)
    throw new Error("cutover_direct_pending_migrations");
  const activeVersions = db.versions();
  if (!direct && !pending.length && hasQualifiedGraph(db.query, activeVersions))
    return;
  let receipt;
  try {
    if (requireDrain) receipt = JSON.parse(env.CUTOVER_RECEIPT || "null");
  } catch {
    throw new Error("cutover_drain_receipt_invalid");
  }
  function check(afterPinning) {
    const rows = db.query(afterPinning ? pinnedDrainQuery : drainQuery);
    if (
      rows.length !== 1 ||
      rows[0].leases !== 0 ||
      rows[0].jobs !== 0 ||
      rows[0].activeExports !== 0 ||
      rows[0].unsafeRefreshes !== 0 ||
      !Number.isSafeInteger(rows[0].historicalReviews) ||
      rows[0].historicalReviews < 0 ||
      !Number.isSafeInteger(rows[0].activationRevision) ||
      rows[0].activationRevision < 0
    )
      throw new Error("cutover_durable_work_outstanding");
    if (requireDrain)
      assertDrainReceipt(
        receipt,
        env.CUTOVER_SIGNING_KEY,
        {
          environment,
          gitSha: head,
          accountId: env.CLOUDFLARE_ACCOUNT_ID,
          databaseId: db.databaseId,
          runId: env.GITHUB_RUN_ID,
          runAttempt: env.GITHUB_RUN_ATTEMPT,
          activeVersions,
          pending,
          activationRevision: rows[0].activationRevision,
        },
        now(),
      );
    return rows[0];
  }
  if (!same(db.pending(), pending)) throw new Error("cutover_history_changed");
  const before = check(!pending.includes("0104_release_repair.sql"));
  if (pending.length) db.apply();
  if (db.pending().length) throw new Error("cutover_incomplete");
  if (!same(db.versions(), activeVersions))
    throw new Error("cutover_worker_changed");
  const after = check(true);
  if (before.activationRevision !== after.activationRevision)
    throw new Error("cutover_activation_changed");
  if (after.historicalReviews !== before.historicalReviews)
    throw new Error("cutover_review_count_changed");
  if (environment === "staging") {
    console.log("Staging migration checks passed.", after);
    return;
  }
  if (direct) {
    console.log(
      "Direct production checks passed. No pending SQL; no staging qualification.",
      after,
    );
    return;
  }
  console.log(
    "Cutover verified; maintain writer freeze through graph qualification.",
    receipt.manifestDigest,
  );
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  if (process.argv.length !== 3) throw new Error("cutover_target_required");
  const head = execFileSync("git", ["rev-parse", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  }).trim();
  applyCutover(process.argv[2], process.env, head);
}
