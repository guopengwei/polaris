// Run with --sql to print the aggregate queries for a separately authorized inventory.
import initSqlJs from "sql.js";

const queries = {
  jobs: `SELECT CASE WHEN worker IN ('ai','document','guideline','second-opinion','deep-search','trial-matcher','molecular-tumor-board','pro-reports') THEN worker ELSE 'unknown' END AS family,
    schema_version AS version, count(*) AS records,
    sum(status IN ('queued','processing')) AS inflight,
    sum(dispatch_pending_at IS NOT NULL) AS pending,
    max(updated_at) AS last_seen FROM llm_jobs GROUP BY family, version ORDER BY family, version`,
  runs: `SELECT orchestration_version AS version, count(*) AS records,
    sum(status IN ('planning','waiting_for_recommendation','dispatching','processing')) AS inflight,
    max(updated_at) AS last_seen FROM run_all_runs GROUP BY version ORDER BY version`,
  manifests: `SELECT schema_version AS version, count(*) AS records,
    sum(status='ready') AS ready, max(updated_at) AS last_seen
    FROM trial_match_manifests GROUP BY version ORDER BY version`,
};
const args = process.argv.slice(2);
if (args.length === 1 && args[0] === "--sql") {
  console.log(Object.values(queries).join(";\n") + ";");
} else if (args.length === 0) {
  const { Database } = await initSqlJs();
  const db = new Database();
  try {
    // In-memory synthetic relations contain only the columns used by the inventory.
    db.run(`CREATE TABLE llm_jobs(worker, schema_version, status, dispatch_pending_at, updated_at);
      INSERT INTO llm_jobs VALUES ('guideline',1,'queued',100,101),('guideline',1,'completed',NULL,102);
      CREATE TABLE run_all_runs(orchestration_version,status,updated_at);
      INSERT INTO run_all_runs VALUES (1,'completed',100),(2,'processing',102);
      CREATE TABLE trial_match_manifests(schema_version,status,updated_at);
      INSERT INTO trial_match_manifests VALUES (1,'ready',101),(2,'ready',102);`);
    const result = { source: "synthetic", remoteInventory: "unknown" };
    for (const [name, query] of Object.entries(queries)) {
      const [rows] = db.exec(query);
      result[name] =
        rows?.values.map((values) =>
          Object.fromEntries(
            rows.columns.map((column, i) => [column, values[i]]),
          ),
        ) ?? [];
    }
    console.log(JSON.stringify(result, null, 2));
  } finally {
    db.close();
  }
} else {
  throw new Error(
    "Usage: node scripts/quality/compatibility-inventory.mjs [--sql]",
  );
}
