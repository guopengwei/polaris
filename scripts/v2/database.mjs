import { readFileSync } from "node:fs";
import { parseJsonc } from "../deploy-all-workers.mjs";
import { v2Bindings } from "../release/v2-config.mjs";

/** @param {Record<string, string | undefined>} [env] */
export function databaseId(environment, env = process.env, required = false) {
  const fallback = v2Bindings("wrangler.v2.jsonc", environment).d1_databases[0]
    .database_id;
  if (environment === "development") {
    if (required) throw new Error("Expected staging or production");
    return fallback;
  }
  const key = "POLARIS_V2_" + environment.toUpperCase() + "_DATABASE_ID";
  const id = env[key]?.toLowerCase();
  if (!id && !required) return fallback;
  const v1 = parseJsonc(
    readFileSync(new URL("../../wrangler.jsonc", import.meta.url), "utf8"),
  );
  const other =
    environment === "production"
      ? env.POLARIS_V2_STAGING_DATABASE_ID
      : env.POLARIS_V2_PRODUCTION_DATABASE_ID;
  if (
    !id ||
    !/^[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/u.test(id) ||
    id.startsWith("00000000-0000-") ||
    // Original NeoPolaris demo has shared identities and must remain isolated.
    id === "21a473f4-af38-4506-9ee2-f9cabb705b55" ||
    id === other?.toLowerCase() ||
    [v1, v1.env.staging].some((config) =>
      config.d1_databases.some((db) => db.database_id === id),
    )
  )
    throw new Error("Expected a separate v2 database for " + key);
  return id;
}
