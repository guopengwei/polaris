#!/usr/bin/env node

import { execFile, execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

const DEFAULT_LIMIT = 100;
const DEFAULT_CONCURRENCY = 8;
export const MAX_BACKFILL_LIMIT = 500;
export const MAX_BACKFILL_CONCURRENCY = 16;
const DEFAULT_BUCKET = "polaris-prod-storage";
const UPDATE_CHUNK_SIZE = 25;
const MAX_WRANGLER_RETRIES = 5;
const WRANGLER_OUTPUT_BUFFER_BYTES = 1024 * 1024 * 64;
const execFileAsync = promisify(execFile);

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
  return parsePositiveInt(value, DEFAULT_LIMIT, MAX_BACKFILL_LIMIT);
}

function parseConcurrency(value) {
  return parsePositiveInt(value, DEFAULT_CONCURRENCY, MAX_BACKFILL_CONCURRENCY);
}

function parsePositiveInt(value, fallback, max) {
  if (!value || !/^\d+$/.test(value)) {
    return fallback;
  }

  const parsed = Number.parseInt(value, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return fallback;
  }

  return Math.min(parsed, max);
}

export function resolveBackfillOptions(argv = process.argv.slice(2)) {
  return {
    all: argv.includes("--all"),
    bucket: parseFlagValue(argv, "bucket") ?? DEFAULT_BUCKET,
    concurrency: parseConcurrency(parseFlagValue(argv, "concurrency")),
    database: parseFlagValue(argv, "database") ?? "DB",
    limit: parseLimit(parseFlagValue(argv, "limit")),
    remote: argv.includes("--remote"),
    write: argv.includes("--write"),
  };
}

export function buildLegacyInsightArtifactsQuery(
  limit = DEFAULT_LIMIT,
  { includeContent = false } = {},
) {
  const safeLimit = parseLimit(String(limit));
  const contentColumns = includeContent
    ? `,
  markdown,
  extracted_text,
  markdown_storage_key,
  extracted_text_storage_key`
    : "";

  return `
SELECT
  job_id,
  document_id,
  patient_id,
  length(markdown) AS markdown_len,
  length(extracted_text) AS text_len${contentColumns}
FROM document_insights
WHERE (
    markdown IS NOT NULL AND markdown_storage_key IS NULL
  )
  OR (
    extracted_text IS NOT NULL AND extracted_text_storage_key IS NULL
  )
ORDER BY updated_at ASC, job_id ASC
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

export function buildArtifactKey(row, extension) {
  return `insights/${row.patient_id}/${row.document_id}/${row.job_id}/legacy-backfill.${extension}`;
}

function parseWranglerJson(output) {
  const start = output.search(/[[{]/);
  if (start === -1) {
    throw new Error("Wrangler did not return JSON output");
  }

  return JSON.parse(output.slice(start));
}

function sleepSync(ms) {
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);
}

function isRetryableWranglerError(error) {
  const output = [
    error?.message,
    error?.stdout,
    error?.stderr,
    ...(Array.isArray(error?.output) ? error.output : []),
  ]
    .filter(Boolean)
    .join("\n");

  return (
    output.includes("Authentication error [code: 10000]") ||
    output.includes("Internal Server Error") ||
    output.includes('"code":10001') ||
    output.includes("fetch failed") ||
    output.includes("Network connection lost")
  );
}

function runWrangler(args, { json = false } = {}) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_WRANGLER_RETRIES; attempt += 1) {
    try {
      const output = execFileSync("pnpm", ["exec", "wrangler", ...args], {
        encoding: "utf8",
        maxBuffer: WRANGLER_OUTPUT_BUFFER_BYTES,
      });

      return json ? parseWranglerJson(output) : output;
    } catch (error) {
      lastError = error;
      if (
        !isRetryableWranglerError(error) ||
        attempt === MAX_WRANGLER_RETRIES
      ) {
        throw new Error(
          `wrangler ${args.slice(0, 3).join(" ")} failed: ${
            error.message ?? String(error)
          }`,
        );
      }
      console.warn(
        `Retrying wrangler ${args.slice(0, 3).join(" ")} after transient error (${attempt}/${MAX_WRANGLER_RETRIES})...`,
      );
      sleepSync(1000 * attempt);
    }
  }

  throw lastError;
}

async function runWranglerAsync(args) {
  let lastError;
  for (let attempt = 1; attempt <= MAX_WRANGLER_RETRIES; attempt += 1) {
    try {
      await execFileAsync("pnpm", ["exec", "wrangler", ...args], {
        maxBuffer: WRANGLER_OUTPUT_BUFFER_BYTES,
      });
      return;
    } catch (error) {
      lastError = error;
      if (
        !isRetryableWranglerError(error) ||
        attempt === MAX_WRANGLER_RETRIES
      ) {
        throw new Error(
          `wrangler ${args.slice(0, 3).join(" ")} failed: ${
            error.message ?? String(error)
          }`,
        );
      }
      console.warn(
        `Retrying wrangler ${args.slice(0, 3).join(" ")} after transient error (${attempt}/${MAX_WRANGLER_RETRIES})...`,
      );
      await new Promise((resolve) => setTimeout(resolve, 1000 * attempt));
    }
  }

  throw lastError;
}

function loadRows(options) {
  const result = runWrangler(
    [
      "d1",
      "execute",
      options.database,
      options.remote ? "--remote" : "--local",
      "--json",
      "--command",
      buildLegacyInsightArtifactsQuery(options.limit, {
        includeContent: options.write,
      }),
    ],
    { json: true },
  );

  return result[0]?.results ?? [];
}

function escapeSqlString(value) {
  return `'${String(value).replace(/'/g, "''")}'`;
}

function escapeSqlValue(value) {
  return value == null ? "NULL" : escapeSqlString(value);
}

function buildUpdateCommand(row, artifacts, migratedAt = new Date()) {
  const metadata = {
    schemaVersion: 1,
    storage: "r2",
    source: "legacy_backfill",
    migratedAt: migratedAt.toISOString(),
    markdownStorageKey: artifacts.markdownStorageKey,
    extractedTextStorageKey: artifacts.extractedTextStorageKey,
  };

  return [
    "UPDATE document_insights SET",
    `markdown_storage_key = ${escapeSqlValue(artifacts.markdownStorageKey)},`,
    `extracted_text_storage_key = ${escapeSqlValue(
      artifacts.extractedTextStorageKey,
    )},`,
    `artifact_metadata = ${escapeSqlString(JSON.stringify(metadata))}`,
    `WHERE job_id = ${escapeSqlString(row.job_id)};`,
  ].join(" ");
}

async function putObject(options, key, content, contentType) {
  const tempDir = mkdtempSync(join(tmpdir(), "polaris-insight-artifact-"));
  const tempFile = join(tempDir, "artifact");

  try {
    writeFileSync(tempFile, content, "utf8");
    await runWranglerAsync([
      "r2",
      "object",
      "put",
      `${options.bucket}/${key}`,
      options.remote ? "--remote" : "--local",
      "--file",
      tempFile,
      "--content-type",
      contentType,
      "--force",
    ]);
  } finally {
    rmSync(tempDir, { force: true, recursive: true });
  }
}

function resolveArtifactKeys(row) {
  return {
    markdownStorageKey:
      row.markdown_storage_key ??
      (row.markdown != null ? buildArtifactKey(row, "md") : null),
    extractedTextStorageKey:
      row.extracted_text_storage_key ??
      (row.extracted_text != null ? buildArtifactKey(row, "txt") : null),
  };
}

async function uploadRowArtifacts(options, row) {
  const artifacts = resolveArtifactKeys(row);

  if (row.markdown != null && !row.markdown_storage_key) {
    await putObject(
      options,
      artifacts.markdownStorageKey,
      row.markdown,
      "text/markdown; charset=utf-8",
    );
  }

  if (row.extracted_text != null && !row.extracted_text_storage_key) {
    await putObject(
      options,
      artifacts.extractedTextStorageKey,
      row.extracted_text,
      "text/plain; charset=utf-8",
    );
  }

  return { row, artifacts };
}

async function mapWithConcurrency(items, limit, fn) {
  const results = [];
  let cursor = 0;

  async function worker() {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      results[index] = await fn(items[index], index);
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, () => worker()),
  );

  return results;
}

function updateRows(options, rows) {
  const migratedAt = new Date();
  for (let index = 0; index < rows.length; index += UPDATE_CHUNK_SIZE) {
    const command = rows
      .slice(index, index + UPDATE_CHUNK_SIZE)
      .map(({ row, artifacts }) =>
        buildUpdateCommand(row, artifacts, migratedAt),
      )
      .join("\n");

    runWrangler([
      "d1",
      "execute",
      options.database,
      options.remote ? "--remote" : "--local",
      "--command",
      command,
    ]);
  }
}

async function runWriteBackfill(options) {
  let total = 0;
  let batches = 0;

  while (true) {
    const rows = loadRows(options);
    if (rows.length === 0) {
      console.log(
        `No legacy document insight artifacts remain. Backfilled ${total} row(s).`,
      );
      return;
    }

    batches += 1;
    console.log(
      `Backfilling batch ${batches}: ${rows.length} row(s), concurrency ${options.concurrency}.`,
    );

    const uploaded = await mapWithConcurrency(
      rows,
      options.concurrency,
      (row) => uploadRowArtifacts(options, row),
    );
    updateRows(options, uploaded);
    total += rows.length;
    console.log(`Backfilled ${total} total row(s).`);

    if (!options.all) {
      console.log(
        `Backfilled ${total} row(s). Re-run with --all to continue until empty.`,
      );
      return;
    }
  }
}

export async function main(argv = process.argv.slice(2)) {
  const options = resolveBackfillOptions(argv);
  if (options.write) {
    await runWriteBackfill(options);
    return;
  }

  console.log(
    execFileSync("pnpm", buildWranglerArgs(options), {
      encoding: "utf8",
    }),
  );
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error(error.message ?? error);
    process.exitCode = 1;
  });
}
