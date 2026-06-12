#!/usr/bin/env node

import { execFileSync } from "node:child_process";

const DEFAULT_LIMIT = 100;
export const MAX_BACKFILL_LIMIT = 500;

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

function parseLimit(value) {
  if (!value || !/^\d+$/.test(value)) {
    return DEFAULT_LIMIT;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_LIMIT;
  }

  return Math.min(parsed, MAX_BACKFILL_LIMIT);
}

export function resolveBackfillOptions(argv = process.argv.slice(2)) {
  return {
    database: parseFlagValue(argv, "database") ?? "DB",
    limit: parseLimit(parseFlagValue(argv, "limit")),
    remote: argv.includes("--remote"),
  };
}

export function buildLegacyInsightArtifactsQuery(limit = DEFAULT_LIMIT) {
  const safeLimit = parseLimit(String(limit));
  return `
SELECT
  job_id,
  document_id,
  patient_id,
  length(markdown) AS markdown_len,
  length(extracted_text) AS text_len
FROM document_insights
WHERE (
    markdown IS NOT NULL AND markdown_storage_key IS NULL
  )
  OR (
    extracted_text IS NOT NULL AND extracted_text_storage_key IS NULL
  )
LIMIT ${safeLimit};
`;
}

export function buildWranglerArgs(options) {
  return [
    "exec",
    "wrangler",
    "d1",
    "execute",
    options.database,
    options.remote ? "--remote" : "--local",
    "--command",
    buildLegacyInsightArtifactsQuery(options.limit),
  ];
}

export function main(argv = process.argv.slice(2)) {
  const options = resolveBackfillOptions(argv);
  const output = execFileSync("pnpm", buildWranglerArgs(options), {
    encoding: "utf8",
  });
  console.log(output);
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main();
}
