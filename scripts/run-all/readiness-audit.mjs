#!/usr/bin/env node

import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
} from "./cli.mjs";
import { runRunAllReadinessAudit } from "./operations.mjs";

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.write === "true") {
    throw new Error("run_all_readiness_audit_is_read_only");
  }
  const report = await runRunAllReadinessAudit({
    db: createWranglerD1Adapter({
      database: args.database ?? "DB",
      config: args.config ?? "wrangler.jsonc",
      remote: args.remote === "true",
      environment: args.env,
    }),
    now: new Date(),
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

if (isDirectExecution(import.meta.url)) {
  main().catch((error) => {
    console.error(
      error instanceof Error ? error.message : "run_all_readiness_audit_failed",
    );
    process.exitCode = 1;
  });
}
