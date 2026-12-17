#!/usr/bin/env node

import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  createWranglerCommandError,
  isDirectExecution,
  parseArgs,
  parseLimit,
  runWranglerOperationWithRetry,
} from "./cli.mjs";

const SECRET_NAME = "CLINICAL_REPROCESS_TOKEN";
const CONFIG_PATH = "wrangler.jsonc";
const DEFAULT_ORIGIN = "https://polaris.dpath.ai";

function runWranglerOnce(args, input) {
  return new Promise((resolve, reject) => {
    const child = spawn("wrangler", args, {
      cwd: process.cwd(),
      env: process.env,
      stdio: ["pipe", "pipe", "pipe"],
    });
    const stdout = [];
    const stderr = [];
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => stderr.push(chunk));
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) resolve();
      else {
        reject(
          createWranglerCommandError(
            Buffer.concat(stdout),
            Buffer.concat(stderr),
            "case_reprocessing_wrangler_failed",
          ),
        );
      }
    });
    if (input) child.stdin.end(`${input}\n`);
    else child.stdin.end();
  });
}

function runWrangler(args, input) {
  return runWranglerOperationWithRetry(() => runWranglerOnce(args, input), {
    retryDelays: [1_000, 2_000, 4_000, 8_000, 16_000, 30_000],
  });
}

async function putTemporaryToken(token) {
  await runWrangler(
    ["secret", "put", SECRET_NAME, "--config", CONFIG_PATH, "--env", ""],
    token,
  );
}

async function deleteTemporaryToken() {
  await runWrangler(
    ["secret", "delete", SECRET_NAME, "--config", CONFIG_PATH, "--env", ""],
    "y",
  );
}

async function invokeBatch({
  origin,
  token,
  batchId,
  cursor,
  limit,
  write,
  scope,
  generation,
  assessmentLimit,
}) {
  const url = new URL("/api/internal/case-reprocessing", origin);
  url.searchParams.set("batchId", batchId);
  url.searchParams.set("limit", String(limit));
  url.searchParams.set("write", String(write));
  if (scope) url.searchParams.set("scope", scope);
  if (generation) url.searchParams.set("generation", String(generation));
  if (assessmentLimit) {
    url.searchParams.set("assessmentLimit", String(assessmentLimit));
  }
  if (cursor) url.searchParams.set("cursor", cursor);
  const response = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(120_000),
  });
  const result = await response.json();
  if (!response.ok) {
    const retryStatus = response.status === 401 ? 503 : response.status;
    throw new Error(
      `case_reprocessing_http ${retryStatus}:${
        typeof result?.error === "string"
          ? result.error
          : "case_reprocessing_request_failed"
      }`,
    );
  }
  return result;
}

export async function runCurrentCaseReprocessingCli(
  argv = process.argv.slice(2),
) {
  const args = parseArgs(argv);
  if (args.remote !== "true") {
    throw new Error("case_reprocessing_remote_confirmation_required");
  }
  const batchId = args["batch-id"];
  if (!batchId) throw new Error("case_reprocessing_batch_id_required");
  const write = args.write === "true";
  const limit = Math.min(parseLimit(args.limit, 5), 5);
  const origin = args.origin ?? DEFAULT_ORIGIN;
  const scope = args.scope ?? (write ? null : "all-current");
  if (!["all-current", "failed-trials", "failed-documents"].includes(scope))
    throw new Error("case_reprocessing_scope_required");
  const generation = Math.max(
    1,
    Math.min(Number.parseInt(args.generation ?? "1", 10), 5),
  );
  const assessmentLimit = Math.max(
    1,
    Math.min(Number.parseInt(args["assessment-limit"] ?? "100", 10), 100),
  );
  const delayMs = Math.max(0, Number.parseInt(args["delay-ms"] ?? "0", 10));
  const maxBatchesValue = args["max-batches"] ?? (write ? "" : "1");
  const maxBatches = Number(maxBatchesValue);
  if (
    !/^[1-9]\d*$/u.test(maxBatchesValue) ||
    !Number.isSafeInteger(maxBatches) ||
    maxBatches > 100
  )
    throw new Error("case_reprocessing_max_batches_required_1_to_100");
  const token = randomBytes(32).toString("hex");
  const aggregate = {
    mode: write ? "write" : "dry-run",
    batchId,
    candidateCount: 0,
    startedCount: 0,
    alreadyScheduledCount: 0,
    ambiguousCount: 0,
    retryableFailureCount: 0,
    issues: [],
    nextCursor: null,
  };

  let operationError;
  let tokenInstalled = false;
  try {
    await putTemporaryToken(token);
    tokenInstalled = true;
    let cursor = args.cursor;
    let batchCount = 0;
    do {
      const report = await runWranglerOperationWithRetry(
        () =>
          invokeBatch({
            origin,
            token,
            batchId,
            cursor,
            limit,
            write,
            scope,
            generation,
            assessmentLimit,
          }),
        { retryDelays: [1_000, 2_000, 4_000, 8_000, 16_000, 30_000] },
      );
      aggregate.candidateCount += report.candidateCount;
      aggregate.startedCount += report.startedCount;
      aggregate.alreadyScheduledCount += report.alreadyScheduledCount;
      aggregate.ambiguousCount += report.ambiguousCount ?? 0;
      aggregate.retryableFailureCount += report.retryableFailureCount;
      aggregate.issues.push(...report.issues);
      batchCount += 1;
      cursor = report.nextCursor ?? undefined;
      aggregate.nextCursor = cursor ?? null;
      if (cursor && delayMs > 0 && write && report.startedCount > 0) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
      }
    } while (cursor && batchCount < maxBatches);
  } catch (error) {
    operationError = error;
  }

  let cleanupError;
  if (tokenInstalled) {
    try {
      await deleteTemporaryToken();
    } catch (error) {
      cleanupError = error;
    }
  }
  if (operationError && cleanupError) {
    throw new AggregateError(
      [operationError, cleanupError],
      `case_reprocessing_operation_and_cleanup_failed:${
        operationError instanceof Error ? operationError.message : "operation"
      }:${cleanupError instanceof Error ? cleanupError.message : "cleanup"}`,
    );
  }
  if (operationError) throw operationError;
  if (cleanupError) throw cleanupError;
  return aggregate;
}

if (isDirectExecution(import.meta.url)) {
  runCurrentCaseReprocessingCli()
    .then((report) => console.log(JSON.stringify(report, null, 2)))
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
