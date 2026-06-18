#!/usr/bin/env node

import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const DEFAULT_DATABASE = "DB";
const DEFAULT_CONFIG = "wrangler.jsonc";
const WRANGLER_OUTPUT_BUFFER_BYTES = 1024 * 1024 * 16;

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

export function parseEmailList(value) {
  const seen = new Set();
  return String(value ?? "")
    .split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean)
    .filter((email) => {
      if (seen.has(email)) {
        return false;
      }
      seen.add(email);
      return true;
    });
}

function normalizeEmailValues(emails) {
  if (Array.isArray(emails)) {
    return parseEmailList(emails.join(","));
  }

  return parseEmailList(emails);
}

export function escapeSqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function buildEmailInList(emails) {
  const normalizedEmails = normalizeEmailValues(emails);
  if (normalizedEmails.length === 0) {
    throw new Error("At least one owner email is required.");
  }

  return normalizedEmails.map(escapeSqlString).join(", ");
}

export function buildAccountPatientsCte(emails) {
  const emailInList = buildEmailInList(emails);

  return `account_patients AS (
  SELECT
    CASE
      WHEN lower(owner.email) IN (${emailInList}) THEN owner.email
      ELSE p.email
    END AS owner_email,
    p.id AS patient_id,
    p.name AS patient_name,
    p.email AS patient_email,
    CASE
      WHEN p.proxy_owner_id IS NOT NULL THEN 'proxy_owner'
      ELSE 'direct'
    END AS patient_scope
  FROM "user" p
  LEFT JOIN "user" owner ON owner.id = p.proxy_owner_id
  WHERE lower(p.email) IN (${emailInList})
    OR lower(owner.email) IN (${emailInList})
)`;
}

export function classifyDerivedDate(input) {
  const {
    documentDate,
    documentDateSource,
    documentDateConfidence,
    rowDate,
    uploadDate,
    currentSource,
    currentConfidence,
  } = input;

  const normalizedDocumentDate = normalizeDate(documentDate);
  const normalizedRowDate = normalizeDate(rowDate);
  const normalizedUploadDate = normalizeDate(uploadDate);
  const normalizedCurrentSource = normalizeProvenanceValue(currentSource);
  const normalizedCurrentConfidence =
    normalizeProvenanceValue(currentConfidence);
  const normalizedDocumentDateSource =
    normalizeProvenanceValue(documentDateSource);
  const normalizedDocumentDateConfidence = normalizeProvenanceValue(
    documentDateConfidence,
  );
  const hasAuthoritativeDocumentDate = isAuthoritativeDocumentDate({
    confidence: normalizedDocumentDateConfidence,
    source: normalizedDocumentDateSource,
  });
  const hasUploadFallbackDocumentDate = isUploadFallbackDocumentDate({
    confidence: normalizedDocumentDateConfidence,
    source: normalizedDocumentDateSource,
  });

  if (
    isExplicitProvenance(
      normalizedCurrentSource,
      normalizedCurrentConfidence,
    ) &&
    !isCorrectableUploadFallback({
      currentConfidence: normalizedCurrentConfidence,
      currentSource: normalizedCurrentSource,
      documentDate: normalizedDocumentDate,
      hasAuthoritativeDocumentDate,
      rowDate: normalizedRowDate,
    })
  ) {
    return {
      source: normalizedCurrentSource,
      confidence: normalizedCurrentConfidence,
    };
  }

  if (
    normalizedDocumentDate &&
    normalizedRowDate &&
    normalizedRowDate === normalizedDocumentDate
  ) {
    return hasUploadFallbackDocumentDate
      ? { source: "upload_date", confidence: "low" }
      : { source: "document_date", confidence: "high" };
  }

  if (
    !normalizedDocumentDate &&
    normalizedRowDate &&
    normalizedUploadDate &&
    normalizedRowDate === normalizedUploadDate
  ) {
    return { source: "upload_date", confidence: "low" };
  }

  if (
    hasAuthoritativeDocumentDate &&
    normalizedDocumentDate &&
    normalizedRowDate &&
    normalizedRowDate === normalizedDocumentDate
  ) {
    return { source: "document_date", confidence: "high" };
  }

  return { source: "legacy_unknown", confidence: "unknown" };
}

function normalizeProvenanceValue(value) {
  if (value == null) {
    return null;
  }

  const normalized = String(value).trim();
  return normalized || null;
}

function isExplicitProvenance(source, confidence) {
  return (
    source != null &&
    confidence != null &&
    source !== "legacy_unknown" &&
    source !== "unknown" &&
    confidence !== "unknown"
  );
}

function isCorrectableUploadFallback({
  currentConfidence,
  currentSource,
  documentDate,
  hasAuthoritativeDocumentDate,
  rowDate,
}) {
  return (
    currentSource === "upload_date" &&
    currentConfidence === "low" &&
    hasAuthoritativeDocumentDate &&
    documentDate != null &&
    rowDate === documentDate
  );
}

function isAuthoritativeDocumentDate({ source, confidence }) {
  return (
    source != null &&
    source !== "legacy_unknown" &&
    source !== "unknown" &&
    source !== "upload_date" &&
    confidence === "high"
  );
}

function isUploadFallbackDocumentDate({ source, confidence }) {
  return source === "upload_date" && confidence === "low";
}

function normalizeDate(value) {
  if (value == null) {
    return null;
  }

  const normalized = String(value).trim();
  const dateMatch = normalized.match(/^\d{4}-\d{2}-\d{2}/);
  return dateMatch?.[0] ?? null;
}

export function buildAuditSql(emails) {
  return `
WITH ${buildAccountPatientsCte(emails)},
provenance_rows AS (
  SELECT
    ap.owner_email,
    ap.patient_id,
    ap.patient_name,
    'document' AS row_kind,
    COALESCE(d.document_date_source, 'legacy_unknown') AS source,
    COALESCE(d.document_date_confidence, 'unknown') AS confidence
  FROM documents d
  INNER JOIN account_patients ap ON ap.patient_id = d.patient_id

  UNION ALL

  SELECT
    ap.owner_email,
    ap.patient_id,
    ap.patient_name,
    'timeline' AS row_kind,
    COALESCE(t.event_date_source, 'legacy_unknown') AS source,
    COALESCE(t.event_date_confidence, 'unknown') AS confidence
  FROM timeline_events t
  INNER JOIN account_patients ap ON ap.patient_id = t.patient_id

  UNION ALL

  SELECT
    ap.owner_email,
    ap.patient_id,
    ap.patient_name,
    'biomarker' AS row_kind,
    COALESCE(b.observed_at_source, 'legacy_unknown') AS source,
    COALESCE(b.observed_at_confidence, 'unknown') AS confidence
  FROM biomarker_results b
  INNER JOIN account_patients ap ON ap.patient_id = b.patient_id
)
SELECT
  owner_email,
  patient_id,
  patient_name,
  row_kind,
  source,
  confidence,
  COUNT(*) AS row_count
FROM provenance_rows
GROUP BY owner_email, patient_id, patient_name, row_kind, source, confidence
ORDER BY owner_email, patient_name, patient_id, row_kind, source, confidence;
`;
}

export function resolveAuditOptions(argv = process.argv.slice(2)) {
  const remote = argv.includes("--remote");
  const local = argv.includes("--local");

  if (remote && local) {
    throw new Error("Choose either --remote or --local, not both.");
  }

  return {
    config: parseFlagValue(argv, "config") ?? DEFAULT_CONFIG,
    database: parseFlagValue(argv, "database") ?? DEFAULT_DATABASE,
    emails: parseEmailList(parseFlagValue(argv, "emails")),
    local: !remote,
    remote,
  };
}

export function buildWranglerD1Args(options, sql) {
  return [
    "exec",
    "wrangler",
    "d1",
    "execute",
    options.database ?? DEFAULT_DATABASE,
    "--json",
    "--command",
    sql,
    "--config",
    options.config ?? DEFAULT_CONFIG,
    options.remote ? "--remote" : "--local",
  ];
}

export function parseWranglerJson(output) {
  const start = String(output).search(/[[{]/);
  if (start === -1) {
    throw new Error("Wrangler did not return JSON output.");
  }

  return JSON.parse(String(output).slice(start));
}

export function extractD1Results(payload) {
  if (Array.isArray(payload)) {
    return payload.flatMap((entry) => entry?.results ?? []);
  }

  return payload?.results ?? [];
}

export function runD1Command(options, sql) {
  const output = execFileSync("pnpm", buildWranglerD1Args(options, sql), {
    encoding: "utf8",
    maxBuffer: WRANGLER_OUTPUT_BUFFER_BYTES,
  });

  return parseWranglerJson(output);
}

export async function runAudit(options, { execute = runD1Command } = {}) {
  assertEmailScope(options.emails);
  const sql = buildAuditSql(options.emails);
  const payload = await execute(options, sql);
  const rows = extractD1Results(payload);

  console.log(
    JSON.stringify(
      {
        database: options.database,
        target: options.remote ? "remote" : "local",
        emails: options.emails,
        counts: rows,
      },
      null,
      2,
    ),
  );

  return rows;
}

export function assertEmailScope(emails) {
  if (!Array.isArray(emails) || emails.length === 0) {
    throw new Error("Pass --emails with one or more owner email addresses.");
  }
}

function printAuditUsage() {
  console.error(
    [
      "Usage:",
      "  node scripts/audit-document-date-provenance.mjs",
      "    --emails owner@example.com[,other@example.com] [--remote|--local]",
      "    [--database DB] [--config wrangler.jsonc]",
    ].join(" "),
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await runAudit(resolveAuditOptions());
  } catch (error) {
    printAuditUsage();
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  }
}
