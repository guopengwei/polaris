#!/usr/bin/env node

import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "./cli.mjs";
import { runSecondOpinionRecovery } from "./operations.mjs";

function createScheduler(workerUrl, apiKey) {
  return {
    async schedule(body) {
      if (!workerUrl || !apiKey) {
        throw new Error("second_opinion_recovery_worker_credentials_required");
      }
      const response = await fetch(
        new URL("/v1/guidelines/jobs/second-opinion", workerUrl),
        {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": apiKey,
          },
          body: JSON.stringify(body),
        },
      );
      if (!response.ok) {
        throw new Error("second_opinion_recovery_schedule_failed");
      }
      return response.json();
    },
  };
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const write = args.write === "true";
  const db = createWranglerD1Adapter({
    database: args.database ?? "DB",
    config: args.config ?? "wrangler.jsonc",
    remote: args.remote === "true",
    environment: args.env,
  });
  const report = await runSecondOpinionRecovery({
    db,
    scheduler: createScheduler(
      args["worker-url"] ?? process.env.SECOND_OPINION_WORKER_URL,
      args["api-key"] ?? process.env.API_AUTH_TOKEN,
    ),
    write,
    adminUserId: args["admin-user-id"],
    patientId: args["patient-id"],
    limit: parseLimit(args.limit),
    now: new Date(),
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

if (isDirectExecution(import.meta.url)) {
  main().catch((error) => {
    console.error(
      error instanceof Error ? error.message : "second_opinion_recovery_failed",
    );
    process.exitCode = 1;
  });
}
