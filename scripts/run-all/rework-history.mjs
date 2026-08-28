#!/usr/bin/env node

import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "./cli.mjs";
import { runClinicalHistoryRework } from "./history-rework-operations.mjs";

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
  const report = await runClinicalHistoryRework({
    db: createWranglerD1Adapter({
      database: args.database ?? "DB",
      config: args.config ?? "wrangler.jsonc",
      remote: args.remote === "true",
      environment: args.env,
    }),
    ...recovery,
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
