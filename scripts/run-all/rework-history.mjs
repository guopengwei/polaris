#!/usr/bin/env node

import { spawn } from "node:child_process";
import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "./cli.mjs";
import { runClinicalHistoryRework } from "./history-rework-operations.mjs";

const WRANGLER_RETRY_DELAYS_MS = [1_000, 2_000, 4_000];
const TRANSIENT_WRANGLER_ERROR =
  /wrangler_transient_transport_failure|fetch failed|network|socket|connection reset|econnreset|etimedout|timed out|timeout|\b429\b|\b5\d\d\b|internal error|temporarily unavailable/iu;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function runWranglerOperationWithRetry(operation, options = {}) {
  const sleep = options.sleep ?? delay;
  const retryDelays = options.retryDelays ?? WRANGLER_RETRY_DELAYS_MS;
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      const retryDelay = retryDelays[attempt];
      if (retryDelay === undefined || !TRANSIENT_WRANGLER_ERROR.test(message)) {
        throw error;
      }
      options.onRetry?.(attempt + 1, retryDelay);
      await sleep(retryDelay);
    }
  }
}

export function createWranglerCommandError(stdout, stderr) {
  const stdoutText = stdout.toString("utf8");
  const stderrText = stderr.toString("utf8").trim();
  if (
    TRANSIENT_WRANGLER_ERROR.test(stdoutText) ||
    TRANSIENT_WRANGLER_ERROR.test(stderrText)
  ) {
    return new Error("wrangler_transient_transport_failure");
  }
  return new Error(stderrText || "clinical_rework_r2_command_failed");
}

function runR2CommandOnce(args, input) {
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
    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve(Buffer.concat(stdout));
        return;
      }
      reject(
        createWranglerCommandError(
          Buffer.concat(stdout),
          Buffer.concat(stderr),
        ),
      );
    });
    if (input !== undefined) child.stdin.end(input);
    else child.stdin.end();
  });
}

function runR2Command(args, input) {
  return runWranglerOperationWithRetry(() => runR2CommandOnce(args, input), {
    onRetry: (attempt, retryDelay) => {
      console.error(
        `Transient Wrangler/R2 failure; retrying ${attempt}/${WRANGLER_RETRY_DELAYS_MS.length} in ${retryDelay}ms.`,
      );
    },
  });
}

function createR2ArchiveAdapter(input) {
  const target = (key) => `${input.bucket}/${key}`;
  const environmentArgs = input.environment ? ["--env", input.environment] : [];
  return {
    async put(key, content) {
      await runR2Command(
        [
          "r2",
          "object",
          "put",
          target(key),
          "--remote",
          "--pipe",
          "--content-type",
          "application/json",
          "--config",
          input.config,
          ...environmentArgs,
        ],
        content,
      );
    },
    async get(key) {
      const value = await runR2Command([
        "r2",
        "object",
        "get",
        target(key),
        "--remote",
        "--pipe",
        "--config",
        input.config,
        ...environmentArgs,
      ]);
      return value.toString("utf8");
    },
  };
}

function createRecoveryAdapter(serviceUrl, apiKey) {
  async function request(path, body) {
    if (!serviceUrl || !apiKey) {
      throw new Error("clinical_rework_service_credentials_required");
    }
    const response = await fetch(new URL(path, serviceUrl), {
      method: "POST",
      headers: { "content-type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify(body),
    });
    if (!response.ok) throw new Error("clinical_rework_service_request_failed");
    return response.json();
  }
  return {
    archive: {
      put: (key, content, referencedR2Keys) =>
        request("/v1/admin/clinical-rework/archive", {
          key,
          content,
          referencedR2Keys,
        }),
      get: async (key) => {
        const result = await request("/v1/admin/clinical-rework/archive/read", {
          key,
        });
        return result.content;
      },
    },
    generator: {
      regenerate: (item) =>
        request("/v1/admin/clinical-rework/regenerate", item),
      promote: (item) => request("/v1/admin/clinical-rework/promote", item),
      verify: (item) => request("/v1/admin/clinical-rework/verify", item),
    },
  };
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const recovery = createRecoveryAdapter(
    args["service-url"] ?? process.env.CLINICAL_REWORK_SERVICE_URL,
    args["api-key"] ?? process.env.API_AUTH_TOKEN,
  );
  const environment = args.env;
  const config = args.config ?? "wrangler.jsonc";
  const archive = args["service-url"]
    ? recovery.archive
    : createR2ArchiveAdapter({
        bucket:
          args.bucket ??
          (environment === "staging"
            ? "polaris-staging-storage"
            : "polaris-prod-storage"),
        config,
        environment,
      });
  const report = await runClinicalHistoryRework({
    db: createWranglerD1Adapter({
      database: args.database ?? "DB",
      config,
      remote: args.remote === "true",
      environment,
    }),
    archive,
    generator: recovery.generator,
    phase: args.phase ?? "inventory",
    batchId: args["batch-id"],
    patientId: args["patient-id"],
    adminUserId: args["admin-user-id"],
    limit: parseLimit(args.limit, 10),
    write: args.write === "true",
    now: new Date(),
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

if (isDirectExecution(import.meta.url)) {
  main().catch((error) => {
    console.error(
      error instanceof Error ? error.message : "clinical_rework_failed",
    );
    process.exitCode = 1;
  });
}
