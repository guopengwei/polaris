#!/usr/bin/env node

import { execFile } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
const projectRoot = join(__dirname, "..", "..");

const DEFAULT_DATABASE = "polaris-prod-db";
const DEFAULT_QUEUE = "polaris-guideline";
const DEFAULT_CONFIG = "wrangler.guideline.jsonc";
const DEFAULT_LIMIT = 3;

function parseArgs(argv) {
  const result = {};
  for (const raw of argv) {
    if (!raw.startsWith("--")) continue;
    const value = raw.slice(2);
    const [flag, ...rest] = value.split("=");
    if (!flag) continue;
    result[flag] = rest.length > 0 ? rest.join("=") : "true";
  }
  return result;
}

function escapeSql(value) {
  return value.replace(/'/g, "''");
}

function isObject(value) {
  return value !== null && typeof value === "object";
}

function parseJsonSafely(value) {
  if (typeof value !== "string") return null;
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

export function extractJsonArray(rawOutput) {
  if (typeof rawOutput !== "string") {
    throw new Error("Expected wrangler output to be a string");
  }

  const start = rawOutput.indexOf("[");
  if (start < 0) {
    throw new Error("Could not locate JSON payload in wrangler output");
  }

  const jsonBlock = rawOutput.slice(start).trim();
  const parsed = JSON.parse(jsonBlock);
  if (!Array.isArray(parsed)) {
    throw new Error("Wrangler output JSON root is not an array");
  }

  return parsed;
}

export function parseGuidelineDeadLetters(rows) {
  if (!Array.isArray(rows)) return [];

  return rows
    .map((row) => {
      if (!isObject(row)) return null;

      const id = typeof row.id === "string" ? row.id : null;
      const payload = parseJsonSafely(row.payload);
      if (!id || !isObject(payload)) return null;

      const type =
        payload.type === "analysis" || payload.type === "recommendation"
          ? payload.type
          : null;
      const messagePayload = isObject(payload.payload) ? payload.payload : null;
      if (!type || !messagePayload) return null;

      return {
        id,
        type,
        messagePayload,
      };
    })
    .filter((record) => record !== null);
}

export function buildReplayRequest(record) {
  if (!record || !isObject(record)) return null;

  const deadLetterId = typeof record.id === "string" ? record.id : null;
  const type =
    record.type === "analysis" || record.type === "recommendation"
      ? record.type
      : null;
  const messagePayload = isObject(record.messagePayload)
    ? record.messagePayload
    : null;

  if (!deadLetterId || !type || !messagePayload) {
    return null;
  }

  if (type === "analysis") {
    const patientId =
      typeof messagePayload.patientId === "string"
        ? messagePayload.patientId
        : null;
    const guidelineId =
      typeof messagePayload.guidelineId === "string"
        ? messagePayload.guidelineId
        : null;

    if (!patientId || !guidelineId) return null;

    return {
      deadLetterId,
      type,
      endpoint: "/v1/guidelines/jobs/analyze",
      body: {
        patientId,
        guidelineId,
        force: Boolean(messagePayload.force),
        language:
          typeof messagePayload.language === "string"
            ? messagePayload.language
            : "en",
      },
    };
  }

  const patientId =
    typeof messagePayload.patientId === "string"
      ? messagePayload.patientId
      : null;
  if (!patientId) return null;

  const limitValue = Number.parseInt(String(messagePayload.limit ?? "5"), 10);
  const limit = Number.isFinite(limitValue)
    ? Math.max(1, Math.min(limitValue, 5))
    : 5;

  return {
    deadLetterId,
    type,
    endpoint: "/v1/guidelines/jobs/recommend",
    body: {
      patientId,
      limit,
      language:
        typeof messagePayload.language === "string"
          ? messagePayload.language
          : "en",
    },
  };
}

function usage() {
  console.log(`Replay pending guideline dead letters by re-submitting jobs.

Usage:
  pnpm queue:replay:guideline-dead-letters -- \\
    --worker-url=https://polaris-guideline.<subdomain>.workers.dev \\
    --api-key=<API_AUTH_TOKEN>

Options:
  --worker-url=URL      Guideline worker base URL (required unless --dry-run)
  --api-key=TOKEN       API auth token sent as x-api-key (required unless --dry-run)
  --database=NAME       D1 database binding/name (default: ${DEFAULT_DATABASE})
  --queue=NAME          Dead-letter queue name filter (default: ${DEFAULT_QUEUE})
  --config=PATH         Wrangler config path (default: ${DEFAULT_CONFIG})
  --limit=N             Max pending dead letters to replay (default: ${DEFAULT_LIMIT})
  --local               Use local D1 instead of remote
  --dry-run             Print replay plan without POSTing or updating rows
  --help                Show this help

Environment variable fallbacks:
  GUIDELINE_WORKER_URL
  API_AUTH_TOKEN`);
}

async function runWranglerD1({ database, sql, config, remote }) {
  const args = ["d1", "execute", database, "--json", "--command", sql];
  args.push(remote ? "--remote" : "--local");
  if (config) {
    args.push("--config", config);
  }

  const { stdout } = await execFileAsync("wrangler", args, {
    cwd: projectRoot,
    maxBuffer: 10 * 1024 * 1024,
  });

  const packets = extractJsonArray(stdout);
  const first = packets[0];
  if (!isObject(first)) {
    return [];
  }

  return Array.isArray(first.results) ? first.results : [];
}

async function replayOne(workerUrl, apiKey, replayRequest) {
  const targetUrl = new URL(replayRequest.endpoint, workerUrl).toString();
  const body = JSON.stringify(replayRequest.body);

  try {
    const response = await fetch(targetUrl, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-api-key": apiKey,
      },
      body,
    });

    const text = await response.text();
    const payload = parseJsonSafely(text);

    if (!response.ok) {
      throw new Error(
        `Replay request failed (${response.status}): ${text.slice(0, 300)}`,
      );
    }

    const jobId =
      isObject(payload) && typeof payload.jobId === "string"
        ? payload.jobId
        : "unknown";
    return { jobId };
  } catch {
    const { stdout } = await execFileAsync(
      "curl",
      [
        "-sS",
        "-X",
        "POST",
        targetUrl,
        "-H",
        "content-type: application/json",
        "-H",
        `x-api-key: ${apiKey}`,
        "--data-raw",
        body,
      ],
      {
        cwd: projectRoot,
        maxBuffer: 10 * 1024 * 1024,
      },
    );

    const payload = parseJsonSafely(stdout);
    const jobId =
      isObject(payload) && typeof payload.jobId === "string"
        ? payload.jobId
        : null;
    if (!jobId) {
      throw new Error(`Replay request failed (curl): ${stdout.slice(0, 300)}`);
    }

    return { jobId };
  }
}

async function resolveDeadLetters({ database, config, remote, deadLetterIds }) {
  if (deadLetterIds.length === 0) return;

  const nowSeconds = Math.floor(Date.now() / 1000);
  const idList = deadLetterIds.map((id) => `'${escapeSql(id)}'`).join(", ");
  const sql = `UPDATE integration_dead_letters
SET status = 'resolved',
    acknowledged_at = ${nowSeconds},
    updated_at = ${nowSeconds}
WHERE id IN (${idList})
  AND status = 'pending';`;

  await runWranglerD1({ database, sql, config, remote });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help === "true" || args.h === "true") {
    usage();
    return;
  }

  const database = args.database ?? DEFAULT_DATABASE;
  const queueName = args.queue ?? DEFAULT_QUEUE;
  const config = args.config ?? DEFAULT_CONFIG;
  const remote = args.local !== "true";
  const dryRun = args["dry-run"] === "true";

  const workerUrl =
    args["worker-url"] ?? args.workerUrl ?? process.env.GUIDELINE_WORKER_URL;
  const apiKey = args["api-key"] ?? args.apiKey ?? process.env.API_AUTH_TOKEN;

  const limitRaw = Number.parseInt(args.limit ?? String(DEFAULT_LIMIT), 10);
  const limit = Number.isFinite(limitRaw)
    ? Math.max(1, Math.min(limitRaw, 200))
    : DEFAULT_LIMIT;

  if (!dryRun) {
    if (!workerUrl) {
      throw new Error("Missing --worker-url (or GUIDELINE_WORKER_URL)");
    }
    if (!apiKey) {
      throw new Error("Missing --api-key (or API_AUTH_TOKEN)");
    }
  }

  const selectSql = `SELECT id, payload
FROM integration_dead_letters
WHERE queue_name = '${escapeSql(queueName)}'
  AND status = 'pending'
ORDER BY created_at ASC
LIMIT ${limit};`;

  const rows = await runWranglerD1({
    database,
    sql: selectSql,
    config,
    remote,
  });
  const parsed = parseGuidelineDeadLetters(rows);
  const requests = parsed
    .map((record) => buildReplayRequest(record))
    .filter((item) => item !== null);

  if (requests.length === 0) {
    console.log("No pending guideline dead letters to replay.");
    return;
  }

  console.log(
    `Found ${requests.length} replayable dead letter(s) in ${database}.`,
  );

  if (dryRun) {
    for (const request of requests) {
      console.log(
        `[dry-run] ${request.deadLetterId} -> ${request.endpoint} ${JSON.stringify(request.body)}`,
      );
    }
    return;
  }

  const successfulIds = [];
  for (const request of requests) {
    try {
      const result = await replayOne(workerUrl, apiKey, request);
      successfulIds.push(request.deadLetterId);
      console.log(
        `Replayed ${request.deadLetterId} (${request.type}) as job ${result.jobId}.`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Failed replay for ${request.deadLetterId}: ${message}`);
    }
  }

  await resolveDeadLetters({
    database,
    config,
    remote,
    deadLetterIds: successfulIds,
  });

  console.log(
    `Replay complete. Succeeded: ${successfulIds.length}; Failed: ${requests.length - successfulIds.length}.`,
  );
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error(
      "Failed to replay guideline dead letters:",
      error instanceof Error ? error.message : String(error),
    );
    process.exitCode = 1;
  });
}
