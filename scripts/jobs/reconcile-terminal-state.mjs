#!/usr/bin/env node

import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "../run-all/cli.mjs";
import { reconcileTerminalJobStates } from "./terminal-state-operations.mjs";

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const report = await reconcileTerminalJobStates({
    db: createWranglerD1Adapter({
      database: args.database ?? "DB",
      config: args.config ?? "wrangler.jsonc",
      remote: args.remote === "true",
      environment: args.env,
    }),
    write: args.write === "true",
    limit: parseLimit(args.limit),
    worker: args.worker,
    jobId: args["job-id"],
    now: new Date(),
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

if (isDirectExecution(import.meta.url)) {
  main().catch((error) => {
    console.error(
      error instanceof Error
        ? error.message
        : "terminal_state_reconcile_failed",
    );
    process.exitCode = 1;
  });
}
