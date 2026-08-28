#!/usr/bin/env node

import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "./cli.mjs";
import { runEmptyGuidelineRemediation } from "./operations.mjs";

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const write = args.write === "true";
  const db = createWranglerD1Adapter({
    database: args.database ?? "DB",
    config: args.config ?? "wrangler.jsonc",
    remote: args.remote === "true",
    environment: args.env,
  });
  const report = await runEmptyGuidelineRemediation({
    db,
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
      error instanceof Error
        ? error.message
        : "empty_guideline_remediation_failed",
    );
    process.exitCode = 1;
  });
}
