import { readdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { z } from "zod";
import { findWranglerConfigs, releaseTarget } from "../deploy-all-workers.mjs";

export const projectRoot = join(
  dirname(fileURLToPath(import.meta.url)),
  "../..",
);
const target = z.string().regex(/^wrangler(?:\.[a-z-]+)?\.jsonc$/);
const field = {
  name: z.string().regex(/^[A-Z][A-Z0-9_]*$/),
  description: z.string().optional(),
  required: z.boolean().optional(),
  app: z
    .strictObject({
      type: z.enum([
        "string",
        "nonempty",
        "url",
        "enum",
        "csv",
        "positiveInteger",
        "nonnegativeInteger",
      ]),
      values: z.array(z.string()).min(1).optional(),
      optional: z.literal(true).optional(),
      useDefault: z.literal(true).optional(),
      emptyDefault: z.literal(true).optional(),
    })
    .optional(),
};
export const manifestSchema = z.strictObject({
  $schema: z.literal("./env.manifest.schema.json"),
  targets: z.array(target).min(1),
  vars: z.array(
    z.strictObject({
      ...field,
      default: z.string().optional(),
      format: z.literal("percent").optional(),
    }),
  ),
  secrets: z.array(z.strictObject({ ...field, targets: z.array(target) })),
});

export function parseManifest(input) {
  const manifest = manifestSchema.parse(input);
  const targets = new Set(manifest.targets);
  if (targets.size !== manifest.targets.length)
    throw new Error("Duplicate Worker target");
  const names = new Set();
  for (const entry of [...manifest.vars, ...manifest.secrets]) {
    if (names.has(entry.name))
      throw new Error(`Duplicate variable ${entry.name}`);
    names.add(entry.name);
    if (
      entry.targets &&
      (new Set(entry.targets).size !== entry.targets.length ||
        entry.targets.some((name) => !targets.has(name)))
    ) {
      throw new Error(`Invalid Worker targets for ${entry.name}`);
    }
    const app = entry.app;
    if (
      app &&
      ((app.type === "enum") !== Boolean(app.values) ||
        (app.useDefault && entry.default === undefined) ||
        (app.emptyDefault && (app.type !== "string" || !entry.targets)) ||
        [app.useDefault, app.emptyDefault, app.optional].filter(Boolean)
          .length > 1)
    )
      throw new Error(`Invalid app field options for ${entry.name}`);
    if (entry.default !== undefined && !validValue(entry, entry.default))
      throw new Error(`Invalid default for ${entry.name}`);
  }
  return manifest;
}

export function loadManifest(root = projectRoot) {
  if (releaseTarget().id !== "v1")
    throw new Error(
      "v1 environment only. Use v2:start for local fixture secrets.",
    );
  return parseManifest(
    JSON.parse(readFileSync(join(root, "config/env.manifest.json"), "utf8")),
  );
}

export function placeholder(name) {
  return `replace-with-${name.toLowerCase().replaceAll("_", "-")}`;
}

export function readValues(content) {
  const values = new Map();
  for (const rawLine of content.split(/\r?\n/u)) {
    const match = rawLine
      .trim()
      .match(/^([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/u);
    if (!match) continue;
    const [, name, raw] = match;
    const quoted = raw.match(/^(["'])(.*)\1(?:\s*#.*)?$/u);
    if (!quoted && /^["']/u.test(raw))
      throw new Error(`Unclosed quoted value for ${name}`);
    // Keep literal backslashes and embedded hashes in existing credentials.
    values.set(name, quoted ? quoted[2] : raw.replace(/\s+#.*$/u, "").trim());
  }
  return values;
}

function validValue(entry, value) {
  if (entry.format === "percent")
    return /^\d{1,3}$/u.test(value) && Number(value) <= 100;
  const type = entry.app?.type;
  if (type === "enum") return entry.app.values.includes(value);
  if (type === "url") return URL.canParse(value);
  if (type === "positiveInteger" || type === "nonnegativeInteger") {
    const number = Number(value);
    return (
      Number.isInteger(number) && number >= (type === "positiveInteger" ? 1 : 0)
    );
  }
  return type !== "nonempty" || value.length > 0;
}

export function checkValues(manifest, values) {
  const entries = [...manifest.vars, ...manifest.secrets];
  const errors = [];
  for (const entry of entries) {
    const value = values.get(entry.name);
    if (value === undefined || value === "") {
      if (
        entry.required !== false ||
        (value === "" && !validValue(entry, value))
      )
        errors.push(`Missing ${entry.name}`);
    } else if (value === placeholder(entry.name) || !validValue(entry, value)) {
      errors.push(`Invalid ${entry.name}`);
    }
  }
  const names = new Set(entries.map(({ name }) => name));
  return {
    errors,
    unknown: [...values.keys()].filter((name) => !names.has(name)),
  };
}

// Only names are returned. Deployment values and local secrets stay private.
export function workerCoverage(manifest, root = projectRoot) {
  const actual = findWranglerConfigs("v1", readdirSync(root)).sort();
  if (JSON.stringify(actual) !== JSON.stringify([...manifest.targets].sort()))
    throw new Error("Wrangler target inventory differs from the manifest");
  const declared = new Set(manifest.vars.map(({ name }) => name));
  return actual.map((target) => {
    const { config, error } = ts.parseConfigFileTextToJson(
      target,
      readFileSync(join(root, target), "utf8"),
    );
    if (error) throw new Error(`Invalid Wrangler config ${target}`);
    /** @type {Record<string, string[]>} */
    const environments = {};
    for (const [scope, configScope] of [
      ["production", config],
      ...Object.entries(config.env ?? {}),
    ]) {
      const names = Object.keys(configScope.vars ?? {}).sort();
      for (const name of names)
        if (!declared.has(name) || typeof configScope.vars[name] !== "string")
          throw new Error(
            `Unknown or non-string variable ${target} ${scope} ${name}`,
          );
      environments[scope] = names;
    }
    return {
      target,
      environments,
      secrets: manifest.secrets
        .filter((s) => s.targets.includes(target))
        .map((s) => s.name),
    };
  });
}
