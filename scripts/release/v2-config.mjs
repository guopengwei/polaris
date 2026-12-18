import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

export const v2Order = [
  "wrangler.workflows.jsonc",
  "wrangler.v2.jsonc",
  "wrangler.ops.jsonc",
];
const roles = ["workflows", "web", "ops"];
// Source configs use reserved D1 IDs. Bind the selected installation at build time.
const environments = ["development", "staging", "production"];

export function v2Bindings(file, environment) {
  const role = roles[v2Order.indexOf(file)];
  if (!role || !environments.includes(environment))
    throw new Error("Unknown v2 target");
  const suffix = environment === "production" ? "" : `-${environment}`;
  const prefix =
    environment === "production"
      ? "polaris-v2-live"
      : `polaris-v2-${environment}`;
  const queue = `${prefix}-notifications`;
  const local = role === "workflows";
  const production = environment === "production";
  const web = role === "web";
  const host = production
    ? "neopolaris.dpath.ai"
    : "polaris-web-staging.dpathsg.workers.dev";
  return {
    name: `polaris-${role}${suffix}`,
    vars: {
      ENVIRONMENT: environment,
      ...(web && production && { GEMINI_MODEL: "gemini-4-hydrogen" }),
      CARE_SPACE_MODE: production ? "private" : "fixture",
      ...(web &&
        environment !== "development" && {
          CARE_SPACE_ORIGIN: "https://" + host,
        }),
    },
    ...(web && {
      workers_dev: environment === "staging",
      routes: production ? [{ pattern: host, custom_domain: true }] : [],
    }),
    d1_databases: [
      {
        binding: "DB",
        database_name: `${prefix}-db`,
        database_id:
          "00000000-0000-4000-8000-00000000000" +
          (environments.indexOf(environment) + 1),
        migrations_dir: "drizzle/v2",
      },
    ],
    r2_buckets: [{ binding: "R2", bucket_name: `${prefix}-storage` }],
    workflows: ["DocumentIngestion", "ClinicalAnalysis", "ArtifactRender"].map(
      (kind, i) => ({
        name: `${prefix}-${["document", "analysis", "render"][i]}`,
        binding: ["DOCUMENT_WORKFLOW", "ANALYSIS_WORKFLOW", "RENDER_WORKFLOW"][
          i
        ],
        class_name: `${kind}Workflow`,
        ...(!local && { script_name: `polaris-workflows${suffix}` }),
      }),
    ),
    ...(!local && {
      durable_objects: {
        bindings: [
          {
            name: "CARE_CASE_ROOM",
            class_name: "CareCaseRoom",
            ...(role === "ops" && { script_name: `polaris-web${suffix}` }),
          },
        ],
      },
    }),
    queues:
      role === "ops"
        ? {
            consumers: [
              {
                queue,
                dead_letter_queue: `${queue}-dead`,
                max_batch_size: 5,
                max_retries: 3,
              },
            ],
          }
        : { producers: [{ binding: "NOTIFICATIONS", queue }] },
    ...(production &&
      role === "ops" && {
        send_email: [
          {
            name: "EMAIL",
            allowed_sender_addresses: ["support@polaris.dpath.ai"],
          },
        ],
      }),
    ...(role === "ops" && {
      triggers: { crons: ["*/5 * * * *"] },
    }),
  };
}

function config(file) {
  const role = roles[v2Order.indexOf(file)];
  return {
    $schema: "node_modules/wrangler/config-schema.json",
    main: `./workers/${role}/index.ts`,
    compatibility_date: "2026-09-03",
    compatibility_flags: ["nodejs_compat"],
    workers_dev: false,
    preview_urls: false,
    observability: { enabled: true, logs: { invocation_logs: false } },
    ...(role === "web" && {
      assets: { directory: "./build-v2/client/" },
      exports: { CareCaseRoom: { type: "durable-object", storage: "sqlite" } },
    }),
    ...v2Bindings(file, "production"),
    env: {
      development: {
        ...v2Bindings(file, "development"),
        compatibility_date: "2026-08-27",
      },
      staging: v2Bindings(file, "staging"),
    },
  };
}

export function validateV2Environment(
  manifest = JSON.parse(
    readFileSync(
      new URL("../../config/v2/env.manifest.json", import.meta.url),
      "utf8",
    ),
  ),
) {
  const names = ["V2_SESSION_SECRET", "V2_FIXTURE_WEBHOOK_SECRET"];
  if (
    !isDeepStrictEqual(manifest, {
      targets: v2Order,
      vars: ["ENVIRONMENT", "CARE_SPACE_MODE"],
      fixtureSecrets: { "wrangler.v2.jsonc": names },
      hostedWeb: { origin: "CARE_SPACE_ORIGIN", secret: "V2_DEMO_PASSWORD" },
      privateWeb: {
        secret: "V2_LIVE_SESSION_SECRET",
        providerSecret: "GEMINI_API_KEY",
      },
      remote: ["staging", "production"],
    })
  )
    throw new Error("Unexpected v2 environment");
  return names;
}
export function validateV2Configs(
  read = (file) =>
    JSON.parse(readFileSync(new URL(`../../${file}`, import.meta.url), "utf8")),
) {
  validateV2Environment();
  for (const file of v2Order) {
    if (!isDeepStrictEqual(read(file), config(file)))
      throw new Error(`Unexpected v2 bindings: ${file}`);
  }
}
if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  if (process.argv[2] === "--generate") {
    for (const file of v2Order)
      writeFileSync(file, `${JSON.stringify(config(file), null, 2)}\n`);
  }
  validateV2Configs();
}
