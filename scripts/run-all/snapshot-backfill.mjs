import { execFile } from "node:child_process";
import { randomBytes } from "node:crypto";
import { promisify } from "node:util";
import {
  isDirectExecution,
  parseArgs,
  parseLimit,
  projectRoot,
} from "./cli.mjs";

const execFileAsync = promisify(execFile);
const CONFIG_PATH = "scripts/run-all/wrangler.snapshot-backfill.jsonc";
const WORKER_NAME_PREFIX = "polaris-run-all-snapshot-backfill-";
const DEPLOYMENT_READY_TIMEOUT_MS = 30_000;

function deploymentOrigin(output) {
  return output.match(/https:\/\/[^\s]+\.workers\.dev/iu)?.[0] ?? null;
}

function wait(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function invokeWorker(url, token, method = "GET") {
  const invocation = await execFileAsync(
    "curl",
    [
      "--silent",
      "--show-error",
      "--max-time",
      "120",
      "--request",
      method,
      "--header",
      `Authorization: Bearer ${token}`,
      "--write-out",
      "\n%{http_code}",
      url,
    ],
    { cwd: projectRoot, env: process.env, maxBuffer: 10 * 1024 * 1024 },
  );
  const separator = invocation.stdout.lastIndexOf("\n");
  return {
    body: invocation.stdout.slice(0, separator),
    status: Number.parseInt(invocation.stdout.slice(separator + 1), 10),
  };
}

async function waitForDeployment(origin, token) {
  const deadline = Date.now() + DEPLOYMENT_READY_TIMEOUT_MS;
  while (Date.now() < deadline) {
    try {
      const response = await invokeWorker(`${origin}/health`, token);
      if (response.status === 200) return;
    } catch {
      // The workers.dev route is still propagating.
    }
    await wait(500);
  }
  throw new Error("snapshot_backfill_deployment_not_ready");
}

export async function runSnapshotBackfillCli(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const write = args.write === "true";
  const remote = args.remote === "true";
  const adminUserId = args["admin-user-id"];
  const environment = args.env;
  if (!remote) {
    throw new Error("snapshot_backfill_remote_confirmation_required");
  }
  if (write && !adminUserId) {
    throw new Error("snapshot_backfill_admin_user_id_required");
  }

  const token = randomBytes(32).toString("hex");
  const workerName = `${WORKER_NAME_PREFIX}${randomBytes(4).toString("hex")}`;
  const wranglerArgs = [
    "deploy",
    "--config",
    CONFIG_PATH,
    "--name",
    workerName,
    "--message",
    "Bounded run-all snapshot maintenance",
    "--var",
    `BACKFILL_TOKEN:${token}`,
  ];
  if (adminUserId) {
    wranglerArgs.push("--var", `BACKFILL_ADMIN_USER_ID:${adminUserId}`);
  }
  if (environment) wranglerArgs.push("--env", environment);

  let operationError;
  let report;
  let deployed = false;

  try {
    const deployment = await execFileAsync("wrangler", wranglerArgs, {
      cwd: projectRoot,
      env: process.env,
      maxBuffer: 10 * 1024 * 1024,
    });
    deployed = true;
    const origin = deploymentOrigin(
      `${deployment.stdout}\n${deployment.stderr}`,
    );
    if (!origin) throw new Error("snapshot_backfill_deployment_url_missing");
    await waitForDeployment(origin, token);
    const url = new URL("/backfill", origin);
    url.searchParams.set("write", String(write));
    url.searchParams.set("limit", String(parseLimit(args.limit)));
    if (args.cursor) url.searchParams.set("cursor", args.cursor);
    let response;
    try {
      response = await invokeWorker(url.toString(), token, "POST");
    } catch (error) {
      throw new Error(
        `snapshot_backfill_request_failed:${(error instanceof Error ? error.message : String(error)).replaceAll(token, "[redacted]")}`,
      );
    }
    if (response.status !== 200) {
      throw new Error(
        `snapshot_backfill_request_failed:${response.status}:${response.body}`,
      );
    }
    report = JSON.parse(response.body);
  } catch (error) {
    operationError = error;
  }

  let cleanupError;
  if (deployed) {
    try {
      await execFileAsync(
        "wrangler",
        [
          "delete",
          workerName,
          "--config",
          CONFIG_PATH,
          "--force",
          ...(environment ? ["--env", environment] : []),
        ],
        { cwd: projectRoot, env: process.env, maxBuffer: 10 * 1024 * 1024 },
      );
    } catch (error) {
      cleanupError = error;
    }
  }

  if (operationError && cleanupError) {
    throw new AggregateError(
      [operationError, cleanupError],
      "snapshot_backfill_operation_and_cleanup_failed",
    );
  }
  if (operationError) throw operationError;
  if (cleanupError) throw cleanupError;
  return report;
}

if (isDirectExecution(import.meta.url)) {
  runSnapshotBackfillCli()
    .then((report) => console.log(JSON.stringify(report, null, 2)))
    .catch((error) => {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    });
}
