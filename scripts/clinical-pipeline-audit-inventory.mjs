import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "./run-all/cli.mjs";

const FINDING_KINDS = new Set([
  "document_dates",
  "corrected_ready",
  "snapshot_manifest",
  "report_generation",
  "pdf_presentation",
  "planning_command",
]);
const quote = (value) => `'${String(value).replaceAll("'", "''")}'`;
const json = (column) =>
  `CASE WHEN json_valid(${column}) THEN ${column} ELSE '{}' END`;

export function resolveInventoryOptions(args) {
  const allowed = new Set([
    "before",
    "after",
    "limit",
    "kind",
    "remote",
    "env",
    "database",
    "config",
    "print-sql",
  ]);
  if (Object.keys(args).some((key) => !allowed.has(key))) {
    throw new Error("inventory_unknown_option_read_only");
  }
  if (!args.before || !/^\d{4}-\d{2}-\d{2}T.*Z$/u.test(args.before)) {
    throw new Error("inventory_before_utc_required");
  }
  const before = Math.floor(Date.parse(args.before) / 1000);
  if (!Number.isSafeInteger(before) || before < 0) {
    throw new Error("inventory_before_invalid");
  }
  if (args.kind && !FINDING_KINDS.has(args.kind)) {
    throw new Error("inventory_kind_invalid");
  }
  return {
    before,
    after: args.after ?? "",
    limit: parseLimit(args.limit, 25),
    kind: args.kind ?? null,
  };
}

/** SELECT-only candidate inventory. No clinical values or object keys leave D1. */
export function buildInventorySql(options) {
  const { before, after = "", kind = null } = options;
  const limit = parseLimit(String(options.limit ?? 25), 25);
  if (!Number.isSafeInteger(before) || before < 0) {
    throw new Error("inventory_before_invalid");
  }
  if (kind !== null && !FINDING_KINDS.has(kind)) {
    throw new Error("inventory_kind_invalid");
  }
  return `WITH report_pdfs AS (
    SELECT 'guideline_analysis_runs' AS recordKind, id, pdf_key, created_at,
      CASE WHEN id GLOB 'guideline:*' THEN 0 ELSE 1 END AS legacyGeneration
    FROM guideline_analysis_runs
    UNION ALL
    SELECT 'second_opinion_reports', id, pdf_key, created_at,
      CASE WHEN id GLOB 'second_opinion:*' THEN 0 ELSE 1 END
    FROM second_opinion_reports
    UNION ALL
    SELECT 'molecular_tumor_board_reports', id, pdf_key, created_at, 0
    FROM molecular_tumor_board_reports
    UNION ALL
    SELECT 'deep_search_reports', id, pdf_key, created_at, 0
    FROM deep_search_reports
    UNION ALL
    SELECT 'trial_search_pdfs', id, pdf_key, created_at, 0
    FROM trial_search_pdfs
  ), findings AS (
    SELECT 'document_dates' AS findingKind, 'documents' AS recordKind,
      d.id AS recordId, 'document_date_edit_with_derived_rows' AS reasonCode
    FROM documents d
    WHERE d.created_at <= ${before}
      AND (d.document_date_source = 'manual' OR EXISTS (
        SELECT 1 FROM document_audit_entries a WHERE a.document_id = d.id
          AND a.action = 'metadata_update' AND a.notes LIKE '%documentDate %'
          AND a.created_at <= ${before}
      ))
      AND (EXISTS (SELECT 1 FROM biomarker_results b WHERE b.document_id = d.id)
        OR EXISTS (SELECT 1 FROM timeline_events t WHERE t.document_id = d.id))
    UNION ALL
    SELECT 'corrected_ready', 'document_insights', i.job_id,
      'legacy_manual_override_unverified'
    FROM document_insights i JOIN documents d ON d.id = i.document_id
    WHERE d.status = 'ready' AND i.created_at <= ${before}
      AND json_extract(${json("i.insight_metadata")}, '$.manualOverride') = 1
      AND i.rowid = (SELECT latest.rowid FROM document_insights latest
        WHERE latest.document_id = d.id
        ORDER BY latest.updated_at DESC, latest.rowid DESC LIMIT 1)
    UNION ALL
    SELECT 'snapshot_manifest', 'patient_context_snapshots', s.id,
      'snapshot_manifest_unverified'
    FROM patient_context_snapshots s
    WHERE s.created_at <= ${before} AND (
      COALESCE(json_type(${json("s.metadata")}, '$.evidenceManifest'), '') <> 'array'
      OR (s.document_count > 0 AND (
        COALESCE(json_type(${json("s.metadata")}, '$.sourceInsights'), '') <> 'array'
        OR json_array_length(${json("s.metadata")}, '$.sourceInsights') = 0
      ))
    )
    UNION ALL
    SELECT 'report_generation', recordKind, id, 'legacy_report_pdf_pair_unverified'
    FROM report_pdfs
    WHERE created_at <= ${before} AND pdf_key IS NOT NULL AND legacyGeneration = 1
    UNION ALL
    SELECT 'pdf_presentation', recordKind, id, 'legacy_pdf_presentation_unverified'
    FROM report_pdfs
    WHERE created_at <= ${before} AND pdf_key IS NOT NULL
      AND substr(pdf_key, -20) <> '/presentation-v2.pdf'
    UNION ALL
    SELECT 'planning_command', 'case_refreshes', id, 'planning_command_missing'
    FROM case_refreshes
    WHERE created_at <= ${before} AND planning_command IS NULL
      AND initialized_revision < planning_revision
  ), candidates AS (
    SELECT findingKind || ':' || recordKind || ':' || recordId AS cursor,
      findingKind, recordKind, recordId, reasonCode FROM findings
  )
  SELECT cursor, findingKind, recordKind, recordId, reasonCode FROM candidates
  WHERE cursor > ${quote(after)}${kind ? ` AND findingKind = ${quote(kind)}` : ""}
  ORDER BY cursor LIMIT ${limit + 1};`;
}

export async function inventoryClinicalPipeline(db, options) {
  const limit = parseLimit(String(options.limit ?? 25), 25);
  const rows = await db.query(buildInventorySql(options));
  // Keep the output contract narrow even if an adapter returns extra columns.
  const findings = rows.slice(0, limit).map((row) => ({
    findingKind: row.findingKind,
    recordKind: row.recordKind,
    recordId: row.recordId,
    reasonCode: row.reasonCode,
  }));
  return {
    mode: "read_only",
    before: new Date(options.before * 1000).toISOString(),
    kind: options.kind ?? null,
    count: findings.length,
    findings,
    nextCursor: rows.length > limit ? (rows[limit - 1]?.cursor ?? null) : null,
  };
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const options = resolveInventoryOptions(args);
  if (args["print-sql"] === "true") {
    process.stdout.write(`${buildInventorySql(options)}\n`);
    return;
  }
  const db = createWranglerD1Adapter({
    database: args.database ?? "DB",
    config: args.config ?? "wrangler.jsonc",
    remote: args.remote === "true",
    environment: args.env,
  });
  const result = await inventoryClinicalPipeline(db, options);
  process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
}

if (isDirectExecution(import.meta.url)) {
  main().catch(() => {
    // Never echo provider stdout, SQL diagnostics, identifiers, or clinical data.
    process.stderr.write("clinical_pipeline_inventory_failed\n");
    process.exitCode = 1;
  });
}
