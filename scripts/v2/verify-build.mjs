import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { gzipSync } from "node:zlib";
import {
  v2Bindings,
  v2Order,
  validateV2Configs,
} from "../release/v2-config.mjs";

import { databaseId } from "./database.mjs";

export const outputs = ["workflows", "server", "ops"];
// These defaults are emitted by the pinned Wrangler and Vite plugin. A new
// binding category requires review even when it is absent from source config.
const generatedDefaults = {
  jsx_factory: "React.createElement",
  jsx_fragment: "React.Fragment",
  rules: [{ type: "ESModule", globs: ["**/*.js", "**/*.mjs"] }],
  triggers: {},
  exports: {},
  durable_objects: { bindings: [] },
  cloudchamber: {},
  logfwdr: { bindings: [] },
  observability: { enabled: true, logs: { invocation_logs: false } },
  python_modules: { exclude: ["**/*.pyc"] },
  dev: {
    ip: "localhost",
    local_protocol: "http",
    upstream_protocol: "http",
    enable_containers: true,
    generate_types: false,
  },
  no_bundle: true,
  ...Object.fromEntries(
    [
      "migrations",
      "kv_namespaces",
      "send_email",
      "connect",
      "vectorize",
      "ai_search_namespaces",
      "ai_search",
      "agent_memory",
      "hyperdrive",
      "services",
      "analytics_engine_datasets",
      "dispatch_namespaces",
      "mtls_certificates",
      "pipelines",
      "secrets_store_secrets",
      "artifacts",
      "unsafe_hello_world",
      "flagship",
      "worker_loaders",
      "ratelimits",
      "vpc_services",
      "vpc_networks",
    ].map((key) => [key, []]),
  ),
};

export function verifyBuiltBindings(file, built, environment) {
  const expected = {
    workers_dev: false,
    ...v2Bindings(file, environment),
    main: "index.js",
    ...(environment !== "production" && { targetEnvironment: environment }),
    compatibility_date:
      environment === "development" ? "2026-08-27" : "2026-09-03",
    compatibility_flags: ["nodejs_compat"],
    preview_urls: false,
  };
  expected.d1_databases[0].database_id = databaseId(environment);
  expected.d1_databases[0].migrations_dir = "../../drizzle/v2";
  if (file === "wrangler.v2.jsonc") {
    expected.assets = { directory: "../client" };
    expected.exports = {
      CareCaseRoom: { type: "durable-object", storage: "sqlite" },
    };
  }
  const path = fileURLToPath(new URL("../../" + file, import.meta.url));
  const defaults = {
    ...generatedDefaults,
    configPath: path,
    userConfigPath: path,
    topLevelName: v2Bindings(file, "production").name,
    definedEnvironments: ["development", "staging"],
  };
  // Defaults can be omitted. Required target fields must always be present.
  if (
    !isDeepStrictEqual({ ...defaults, ...built }, { ...defaults, ...expected })
  )
    throw new Error("Wrong generated v2 Worker or bindings: " + file);
}

export function bundleIdentity(path) {
  const files = readdirSync(path, { recursive: true })
    .filter(
      (n) =>
        !n.startsWith(".") && (/\.(js|css)$/.test(n) || n === "wrangler.json"),
    )
    .sort();
  const hash = createHash("sha256");
  let gzipBytes = 0;
  for (const file of files) {
    const bytes = readFileSync(path + "/" + file);
    if (file !== "wrangler.json") gzipBytes += gzipSync(bytes).length;
    hash
      .update(file)
      .update("\0")
      .update(createHash("sha256").update(bytes).digest("hex"))
      .update("\n");
  }
  return { files: files.length, sha256: hash.digest("hex"), gzipBytes };
}
// Substitute the selected v2 database only in freshly compiled files.
export function bindBuildDatabase(environment) {
  const id = databaseId(environment);
  for (const role of outputs) {
    const file = "build-v2/" + role + "/wrangler.json";
    const config = JSON.parse(readFileSync(file, "utf8"));
    if (config.vars.ENVIRONMENT !== environment)
      throw new Error("Unexpected build environment");
    config.d1_databases[0].database_id = id;
    writeFileSync(file, JSON.stringify(config, null, 2) + "\n");
  }
}

export function verifyDeployment(environment) {
  databaseId(environment, process.env, true);
  verifyBuild(environment);
}

export function verifyBuild(environment) {
  validateV2Configs();
  for (const [i, file] of v2Order.entries()) {
    const path = "build-v2/" + outputs[i];
    verifyBuiltBindings(
      file,
      JSON.parse(readFileSync(path + "/wrangler.json", "utf8")),
      environment,
    );
  }
  const identities = {};
  for (const role of [...outputs, "client"]) {
    const bundle = bundleIdentity("build-v2/" + role);
    identities[role] = bundle;
    console.log(
      role,
      bundle.gzipBytes,
      "gzip bytes",
      bundle.files,
      "files",
      bundle.sha256,
    );
    if (!bundle.gzipBytes) throw new Error("Empty v2 bundle");
  }
  return identities;
}
