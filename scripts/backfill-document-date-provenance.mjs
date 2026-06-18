#!/usr/bin/env node

import { pathToFileURL } from "node:url";

import {
  assertEmailScope,
  buildAccountPatientsCte,
  buildWranglerD1Args,
  classifyDerivedDate,
  escapeSqlString,
  extractD1Results,
  parseEmailList,
  runD1Command,
} from "./audit-document-date-provenance.mjs";

const DEFAULT_DATABASE = "DB";
const DEFAULT_CONFIG = "wrangler.jsonc";
const APPLY_BATCH_SIZE = 100;
const MAX_SQL_PREVIEW = 20;

function parseFlagValue(argv, flagName) {
  const inline = argv.find((arg) => arg.startsWith(`--${flagName}=`));
  if (inline) {
    return inline.split("=").slice(1).join("=");
  }

  const flagIndex = argv.indexOf(`--${flagName}`);
  if (flagIndex >= 0 && argv[flagIndex + 1]?.startsWith("--") === false) {
    return argv[flagIndex + 1];
  }

  return undefined;
}

export function resolveBackfillOptions(argv = process.argv.slice(2)) {
  const remote = argv.includes("--remote");
  const local = argv.includes("--local");
  const apply = argv.includes("--apply");
  const dryRun = argv.includes("--dry-run") || !apply;

  if (remote && local) {
    throw new Error("Choose either --remote or --local, not both.");
  }
  if (apply && argv.includes("--dry-run")) {
    throw new Error("Choose either --apply or --dry-run, not both.");
  }

  return {
    apply,
    config: parseFlagValue(argv, "config") ?? DEFAULT_CONFIG,
    database: parseFlagValue(argv, "database") ?? DEFAULT_DATABASE,
    dryRun,
    emails: parseEmailList(parseFlagValue(argv, "emails")),
    local: !remote,
    remote,
  };
}

function buildUploadDateExpression(qualifier = "d") {
  const uploadedAtColumn = qualifier
    ? `${qualifier}.uploaded_at`
    : "uploaded_at";
  return `
CASE
  WHEN ${uploadedAtColumn} >= 100000000000 THEN date(${uploadedAtColumn} / 1000, 'unixepoch')
  ELSE date(${uploadedAtColumn}, 'unixepoch')
END`;
}

const uploadDateExpression = buildUploadDateExpression("d");
const documentUploadDateExpression = buildUploadDateExpression("");

export function buildCandidateSql(emails) {
  return `
WITH ${buildAccountPatientsCte(emails)}
SELECT
  ap.owner_email,
  ap.patient_id,
  ap.patient_name,
  d.id AS document_id,
  d.title AS document_title,
  d.document_date,
  d.document_date_source AS document_date_source,
  d.document_date_confidence AS document_date_confidence,
  ${uploadDateExpression} AS upload_date,
  'document' AS row_kind,
  d.id AS row_id,
  d.document_date AS row_date,
  d.document_date_source AS current_source,
  d.document_date_confidence AS current_confidence
FROM documents d
INNER JOIN account_patients ap ON ap.patient_id = d.patient_id
WHERE d.document_date IS NOT NULL

UNION ALL

SELECT
  ap.owner_email,
  ap.patient_id,
  ap.patient_name,
  d.id AS document_id,
  d.title AS document_title,
  d.document_date,
  d.document_date_source AS document_date_source,
  d.document_date_confidence AS document_date_confidence,
  ${uploadDateExpression} AS upload_date,
  'timeline' AS row_kind,
  t.id AS row_id,
  t.event_date AS row_date,
  t.event_date_source AS current_source,
  t.event_date_confidence AS current_confidence
FROM timeline_events t
INNER JOIN documents d ON d.id = t.document_id AND d.patient_id = t.patient_id
INNER JOIN account_patients ap ON ap.patient_id = t.patient_id

UNION ALL

SELECT
  ap.owner_email,
  ap.patient_id,
  ap.patient_name,
  d.id AS document_id,
  d.title AS document_title,
  d.document_date,
  d.document_date_source AS document_date_source,
  d.document_date_confidence AS document_date_confidence,
  ${uploadDateExpression} AS upload_date,
  'biomarker' AS row_kind,
  b.id AS row_id,
  b.observed_at AS row_date,
  b.observed_at_source AS current_source,
  b.observed_at_confidence AS current_confidence
FROM biomarker_results b
INNER JOIN documents d ON d.id = b.document_id AND d.patient_id = b.patient_id
INNER JOIN account_patients ap ON ap.patient_id = b.patient_id
ORDER BY owner_email, patient_name, document_title, row_kind, row_date, row_id;
`;
}

export function buildTimelineUpdateSql({
  id,
  patientId,
  documentId,
  rowDate,
  currentSource,
  currentConfidence,
  source,
  confidence,
  parentDocument = undefined,
}) {
  return `
UPDATE timeline_events
SET
  event_date_source = ${escapeSqlString(source)},
  event_date_confidence = ${escapeSqlString(confidence)},
  event_date_note = NULL,
  updated_at = CAST(strftime('%s', 'now') AS INTEGER)
WHERE id = ${escapeSqlString(id)}
  ${buildUpdateGuard("patient_id", patientId, "=")}
  ${buildUpdateGuard("document_id", documentId, "=")}
  ${buildUpdateGuard("event_date", rowDate)}
  ${buildUpdateGuard("event_date_source", currentSource)}
  ${buildUpdateGuard("event_date_confidence", currentConfidence)}
  ${buildParentDocumentGuard({ documentId, parentDocument, patientId })}
  AND (
    event_date_source IS NOT ${escapeSqlString(source)}
    OR event_date_confidence IS NOT ${escapeSqlString(confidence)}
  );
`;
}

export function buildBiomarkerUpdateSql({
  id,
  patientId,
  documentId,
  rowDate,
  currentSource,
  currentConfidence,
  source,
  confidence,
  parentDocument = undefined,
}) {
  return `
UPDATE biomarker_results
SET
  observed_at_source = ${escapeSqlString(source)},
  observed_at_confidence = ${escapeSqlString(confidence)},
  observed_at_note = NULL,
  updated_at = CAST(strftime('%s', 'now') AS INTEGER)
WHERE id = ${escapeSqlString(id)}
  ${buildUpdateGuard("patient_id", patientId, "=")}
  ${buildUpdateGuard("document_id", documentId, "=")}
  ${buildUpdateGuard("observed_at", rowDate)}
  ${buildUpdateGuard("observed_at_source", currentSource)}
  ${buildUpdateGuard("observed_at_confidence", currentConfidence)}
  ${buildParentDocumentGuard({ documentId, parentDocument, patientId })}
  AND (
    observed_at_source IS NOT ${escapeSqlString(source)}
    OR observed_at_confidence IS NOT ${escapeSqlString(confidence)}
  );
`;
}

export function buildDocumentUpdateSql({
  id,
  patientId,
  rowDate,
  currentSource,
  currentConfidence,
  source,
  confidence,
  uploadDate,
}) {
  return `
UPDATE documents
SET
  document_date_source = ${escapeSqlString(source)},
  document_date_confidence = ${escapeSqlString(confidence)},
  document_date_note = NULL,
  updated_at = CAST(strftime('%s', 'now') AS INTEGER)
WHERE id = ${escapeSqlString(id)}
  ${buildUpdateGuard("patient_id", patientId, "=")}
  ${buildUpdateGuard("document_date", rowDate)}
  ${buildUpdateGuard("document_date_source", currentSource)}
  ${buildUpdateGuard("document_date_confidence", currentConfidence)}
  AND (
${indentSql(documentUploadDateExpression, 4)}
  ) IS ${sqlValue(uploadDate)}
  AND (
    document_date_source IS NOT ${escapeSqlString(source)}
    OR document_date_confidence IS NOT ${escapeSqlString(confidence)}
  );
`;
}

function buildParentDocumentGuard({ documentId, parentDocument, patientId }) {
  if (!parentDocument || documentId === undefined || patientId === undefined) {
    return "";
  }

  return `AND EXISTS (
    SELECT 1
    FROM documents d
    WHERE d.id = ${sqlValue(documentId)}
      AND d.patient_id = ${sqlValue(patientId)}
      AND d.document_date IS ${sqlValue(parentDocument.documentDate)}
      AND d.document_date_source IS ${sqlValue(
        parentDocument.documentDateSource,
      )}
      AND d.document_date_confidence IS ${sqlValue(
        parentDocument.documentDateConfidence,
      )}
      AND (
${indentSql(uploadDateExpression, 8)}
      ) IS ${sqlValue(parentDocument.uploadDate)}
  )`;
}

function buildUpdateGuard(column, value, operator = "IS") {
  if (value === undefined) {
    return "";
  }

  return `AND ${column} ${operator} ${sqlValue(value)}`;
}

function sqlValue(value) {
  return value == null ? "NULL" : escapeSqlString(value);
}

function indentSql(sql, spaces) {
  const prefix = " ".repeat(spaces);
  return sql
    .trim()
    .split("\n")
    .map((line) => `${prefix}${line}`)
    .join("\n");
}

export { buildWranglerD1Args };

export function summarizeBackfillPlan(rows) {
  const items = rows
    .map((row) => {
      const classification =
        row.row_kind === "document"
          ? classifyDocumentRow(row)
          : classifyCandidateRow(row);
      const currentSource = row.current_source ?? "legacy_unknown";
      const currentConfidence = row.current_confidence ?? "unknown";
      const parentDocument = {
        documentDate: row.document_date,
        documentDateConfidence: row.document_date_confidence,
        documentDateSource: row.document_date_source,
        uploadDate: row.upload_date,
      };

      if (
        currentSource === classification.source &&
        currentConfidence === classification.confidence
      ) {
        return null;
      }

      const sql =
        row.row_kind === "document"
          ? buildDocumentUpdateSql({
              id: row.row_id,
              currentConfidence: row.current_confidence,
              currentSource: row.current_source,
              patientId: row.patient_id,
              rowDate: row.row_date,
              uploadDate: row.upload_date,
              ...classification,
            })
          : row.row_kind === "timeline"
            ? buildTimelineUpdateSql({
                id: row.row_id,
                currentConfidence: row.current_confidence,
                currentSource: row.current_source,
                documentId: row.document_id,
                parentDocument,
                patientId: row.patient_id,
                rowDate: row.row_date,
                ...classification,
              })
            : buildBiomarkerUpdateSql({
                id: row.row_id,
                currentConfidence: row.current_confidence,
                currentSource: row.current_source,
                documentId: row.document_id,
                parentDocument,
                patientId: row.patient_id,
                rowDate: row.row_date,
                ...classification,
              });

      return {
        confidence: classification.confidence,
        currentConfidence,
        currentSource,
        documentId: row.document_id,
        documentTitle: row.document_title,
        ownerEmail: row.owner_email,
        patientId: row.patient_id,
        patientName: row.patient_name,
        rowId: row.row_id,
        rowKind: row.row_kind,
        rowDate: row.row_date,
        source: classification.source,
        sql,
      };
    })
    .filter(Boolean)
    .sort(compareBackfillItems);

  return {
    byConfidence: countBy(items, "confidence"),
    byRowKind: countBy(items, "rowKind"),
    bySource: countBy(items, "source"),
    items,
    scanned: rows.length,
    total: items.length,
  };
}

function compareBackfillItems(left, right) {
  return (
    rowKindApplyPriority(left.rowKind) - rowKindApplyPriority(right.rowKind)
  );
}

function rowKindApplyPriority(rowKind) {
  return rowKind === "document" ? 1 : 0;
}

function classifyCandidateRow(row) {
  return classifyDerivedDate({
    currentConfidence: row.current_confidence,
    currentSource: row.current_source,
    documentDate: row.document_date,
    documentDateConfidence: row.document_date_confidence,
    documentDateSource: row.document_date_source,
    rowDate: row.row_date,
    uploadDate: row.upload_date,
  });
}

function classifyDocumentRow(row) {
  return classifyDerivedDate({
    currentConfidence: row.current_confidence,
    currentSource: row.current_source,
    documentDate: row.document_date,
    documentDateConfidence: row.document_date_confidence,
    documentDateSource: row.document_date_source,
    rowDate: row.row_date,
    uploadDate: row.upload_date,
  });
}

function countBy(items, key) {
  return items.reduce((counts, item) => {
    const value = item[key] ?? "unknown";
    counts[value] = (counts[value] ?? 0) + 1;
    return counts;
  }, {});
}

async function loadCandidates(options) {
  const payload = runD1Command(options, buildCandidateSql(options.emails));
  return extractD1Results(payload);
}

async function executeUpdate(options, sql) {
  return runD1Command(options, sql);
}

function extractD1ChangedRows(payload) {
  const entries = Array.isArray(payload) ? payload : [payload];
  let total = 0;
  let hasChangeMetadata = false;

  for (const entry of entries) {
    const changedRows = readD1ChangeCount(entry);
    if (changedRows == null) {
      continue;
    }

    hasChangeMetadata = true;
    total += changedRows;
  }

  return hasChangeMetadata ? total : null;
}

function readD1ChangeCount(entry) {
  if (!entry || typeof entry !== "object") {
    return null;
  }

  const metadata = entry.meta;
  if (metadata && typeof metadata === "object") {
    const metaChanges = readFiniteNumber(metadata, "changes");
    if (metaChanges != null) {
      return metaChanges;
    }

    const rowsWritten = readFiniteNumber(metadata, "rows_written");
    if (rowsWritten != null) {
      return rowsWritten;
    }
  }

  return readFiniteNumber(entry, "changes");
}

function readFiniteNumber(value, key) {
  const numericValue = value?.[key];
  return typeof numericValue === "number" && Number.isFinite(numericValue)
    ? numericValue
    : null;
}

function assertExpectedUpdateCount(item, changedRows) {
  if (changedRows == null) {
    throw new Error(
      [
        "Unable to verify D1 changed row count for",
        `${item.rowKind} ${item.rowId}.`,
        "Wrangler response did not include meta.changes.",
      ].join(" "),
    );
  }

  if (changedRows !== 1) {
    throw new Error(
      [
        `Expected 1 D1 row changed for ${item.rowKind} ${item.rowId},`,
        `got ${changedRows} D1 rows.`,
        "The guarded update may be stale.",
      ].join(" "),
    );
  }
}

function assertExpectedBatchUpdateCount(batch, changedRows) {
  if (batch.length === 1) {
    assertExpectedUpdateCount(batch[0], changedRows);
    return;
  }

  if (changedRows == null) {
    throw new Error(
      [
        "Unable to verify D1 changed row count for",
        `${batch.length} backfill rows.`,
        "Wrangler response did not include meta.changes.",
      ].join(" "),
    );
  }

  if (changedRows !== batch.length) {
    throw new Error(
      [
        `Expected ${batch.length} D1 rows changed for backfill batch,`,
        `got ${changedRows} D1 rows.`,
        "At least one guarded update may be stale.",
      ].join(" "),
    );
  }
}

function buildBatchSql(batch) {
  return batch.map((item) => item.sql.trim()).join("\n\n");
}

function chunkItems(items, size) {
  const chunks = [];
  for (let index = 0; index < items.length; index += size) {
    chunks.push(items.slice(index, index + size));
  }
  return chunks;
}

export async function runBackfill(
  options,
  {
    execute = executeUpdate,
    loadCandidates: loadCandidateRows = loadCandidates,
  } = {},
) {
  assertEmailScope(options.emails);
  const rows = await loadCandidateRows(options);
  const plan = summarizeBackfillPlan(rows);

  if (options.dryRun) {
    printBackfillPlan(options, plan);
    return plan;
  }

  if (!options.apply) {
    throw new Error("Refusing to update rows without explicit --apply.");
  }

  let applied = 0;
  for (const batch of chunkItems(plan.items, APPLY_BATCH_SIZE)) {
    const payload = await execute(options, buildBatchSql(batch));
    const changedRows = extractD1ChangedRows(payload);
    assertExpectedBatchUpdateCount(batch, changedRows);
    applied += changedRows;
  }

  const result = {
    ...plan,
    applied,
  };

  console.log(
    JSON.stringify(
      {
        applied,
        byConfidence: plan.byConfidence,
        byRowKind: plan.byRowKind,
        bySource: plan.bySource,
        database: options.database,
        planned: plan.total,
        target: options.remote ? "remote" : "local",
      },
      null,
      2,
    ),
  );

  return result;
}

function printBackfillPlan(options, plan) {
  console.log(
    JSON.stringify(
      {
        byConfidence: plan.byConfidence,
        byRowKind: plan.byRowKind,
        bySource: plan.bySource,
        database: options.database,
        dryRun: true,
        emails: options.emails,
        preview: plan.items.slice(0, MAX_SQL_PREVIEW).map((item) => ({
          currentConfidence: item.currentConfidence,
          currentSource: item.currentSource,
          documentId: item.documentId,
          patientId: item.patientId,
          rowId: item.rowId,
          rowKind: item.rowKind,
          sql: item.sql.trim(),
          targetConfidence: item.confidence,
          targetSource: item.source,
        })),
        previewLimit: MAX_SQL_PREVIEW,
        scanned: plan.scanned,
        target: options.remote ? "remote" : "local",
        total: plan.total,
      },
      null,
      2,
    ),
  );
}

function printBackfillUsage() {
  console.error(
    [
      "Usage:",
      "  node scripts/backfill-document-date-provenance.mjs",
      "    --emails owner@example.com[,other@example.com]",
      "    [--dry-run|--apply] [--remote|--local]",
      "    [--database DB] [--config wrangler.jsonc]",
    ].join(" "),
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await runBackfill(resolveBackfillOptions());
  } catch (error) {
    printBackfillUsage();
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
