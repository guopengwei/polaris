#!/usr/bin/env node

import { spawn } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, join } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(__filename)));

const manifestPath = join(projectRoot, "config/env.manifest.json");
const wranglerConfigSuffix = ".jsonc";

function findWranglerConfigs() {
  const entries = readdirSync(projectRoot, { withFileTypes: true });
  return entries
    .filter(
      (entry) =>
        entry.isFile() &&
        entry.name.startsWith("wrangler") &&
        entry.name.endsWith(wranglerConfigSuffix) &&
        !entry.name.endsWith(".jsonc.example"),
    )
    .map((entry) => entry.name)
    .sort();
}

export function parseArgs(argv) {
  const options = {
    env: undefined,
    production: false,
    dryRun: false,
    varsFile: ".dev.vars",
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === "--") {
      if (index !== argv.length - 1) {
        throw new Error("Unexpected secret-push arguments after --");
      }
      break;
    }
    if (arg === "--env" || arg === "-e") {
      const value = argv[index + 1]?.trim();
      if (!value) throw new Error(`${arg} requires an environment`);
      options.env = value;
      index += 1;
    } else if (arg.startsWith("--env=")) {
      const value = arg.slice("--env=".length).trim();
      if (!value) throw new Error("--env requires an environment");
      options.env = value;
    } else if (arg === "--production") {
      options.production = true;
    } else if (arg === "--dry-run") {
      options.dryRun = true;
    } else if (arg === "--vars-file") {
      const value = argv[index + 1]?.trim();
      if (!value) throw new Error("--vars-file requires a file path");
      options.varsFile = value;
      index += 1;
    } else if (arg.startsWith("--vars-file=")) {
      const value = arg.slice("--vars-file=".length).trim();
      if (!value) throw new Error("--vars-file requires a file path");
      options.varsFile = value;
    } else {
      throw new Error(`Unknown argument "${arg}"`);
    }
  }

  if (options.env === "production") {
    throw new Error(
      "Production is the top-level Wrangler environment; use --production.",
    );
  }
  if (options.production && options.env) {
    throw new Error("--production cannot be combined with --env");
  }
  if (!options.production && !options.env) {
    throw new Error(
      "Secret pushes require an explicit target: --production or --env staging/development.",
    );
  }
  return options;
}

function parseEnv(content) {
  const map = new Map();
  for (const rawLine of content.split("\n")) {
    const line = rawLine.trim();
    if (line.length === 0 || line.startsWith("#")) {
      continue;
    }
    const match = line.match(/^([A-Za-z0-9_]+)\s*=\s*(.*)$/);
    if (!match) {
      continue;
    }
    const [, key, rawValue] = match;
    let value = rawValue.trim();
    if (value.startsWith('"') && value.endsWith('"')) {
      value = value.slice(1, -1);
    } else if (value.startsWith("'") && value.endsWith("'")) {
      value = value.slice(1, -1);
    }
    map.set(key, value);
  }
  return map;
}

function toPlaceholder(name) {
  return `replace-with-${name.toLowerCase().replace(/_/g, "-")}`;
}

async function loadManifest() {
  const raw = await readFile(manifestPath, "utf8");
  return JSON.parse(raw);
}

async function loadDevVars(varsFile) {
  const varsPath = isAbsolute(varsFile)
    ? varsFile
    : join(projectRoot, varsFile);
  if (!existsSync(varsPath)) {
    throw new Error(
      `${varsFile} not found. Copy .dev.vars.example to that target-specific path and fill secret values first.`,
    );
  }
  const raw = await readFile(varsPath, "utf8");
  return parseEnv(raw);
}

/**
 * Sleep for a given number of milliseconds
 */
function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Retry a function with exponential backoff
 */
async function retryWithBackoff(fn, options = {}) {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffFactor = 2,
    onRetry = () => {},
  } = options;

  let lastError;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      if (attempt < maxRetries) {
        const delay = Math.min(
          initialDelay * backoffFactor ** attempt,
          maxDelay,
        );
        onRetry(error, attempt + 1, delay);
        await sleep(delay);
      }
    }
  }

  throw lastError;
}

function buildCommandArgs(secretName, envName, configPath) {
  const args = ["exec", "wrangler"];
  if (configPath) {
    args.push("--config", configPath);
  }
  args.push("secret", "put", secretName);
  if (envName) {
    args.push("--env", envName);
  }
  return args;
}

async function pushSecret(secretName, value, envName, configPath, dryRun) {
  const args = buildCommandArgs(secretName, envName, configPath);
  if (dryRun) {
    console.log(
      `ℹ️  [dry-run] pnpm ${args.join(
        " ",
      )} <<< ${secretName.length} chars (config: ${configPath})`,
    );
    return;
  }

  console.log(
    `➡️  Setting secret ${secretName} (config: ${configPath}${
      envName ? `, env: ${envName}` : ""
    })`,
  );

  await retryWithBackoff(
    () => {
      return new Promise((resolve, reject) => {
        const child = spawn("pnpm", args, {
          cwd: projectRoot,
          stdio: ["pipe", "inherit", "inherit"],
        });

        child.once("error", reject);
        child.once("exit", (code) => {
          if (code === 0) {
            resolve();
          } else {
            reject(new Error(`wrangler exited with code ${code}`));
          }
        });
        child.stdin.write(value);
        child.stdin.write("\n");
        child.stdin.end();
      });
    },
    {
      maxRetries: 3,
      initialDelay: 2000,
      maxDelay: 10000,
      backoffFactor: 2,
      onRetry: (error, attempt, delay) => {
        console.log(
          `   ⚠️  Retry ${attempt}/3 after ${delay}ms (${error.message})`,
        );
      },
    },
  );
}

/**
 * Worker-specific secret mappings
 * Only push secrets that are actually used by each worker
 */
export const WORKER_SECRETS = {
  "wrangler.jsonc": [
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GEMINI_API_KEY",
    "OPENAI_API_KEY",
    "LLM_CACHE_ENCRYPTION_KEYS",
    "API_AUTH_TOKEN",
    "STRIPE_SECRET_KEY",
    "STRIPE_WEBHOOK_SECRET",
  ],
  "wrangler.api.jsonc": [
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "API_AUTH_TOKEN",
  ],
  "wrangler.doc.jsonc": ["GEMINI_API_KEY", "OPENAI_API_KEY"],
  "wrangler.ai.jsonc": [
    "GEMINI_API_KEY",
    "OPENAI_API_KEY",
    "LLM_CACHE_ENCRYPTION_KEYS",
  ],
  "wrangler.gemini-proxy.jsonc": ["GEMINI_API_KEY", "PROXY_API_TOKEN"],
  "wrangler.deep-search.jsonc": ["GEMINI_API_KEY", "OPENAI_API_KEY"],
  "wrangler.guideline.jsonc": [
    "API_AUTH_TOKEN",
    "GEMINI_API_KEY",
    "OPENAI_API_KEY",
  ],
  "wrangler.molecular-tumor-board.jsonc": ["GEMINI_API_KEY"],
  "wrangler.pro-reports.jsonc": ["GEMINI_API_KEY"],
  "wrangler.notifications.jsonc": [
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "GEMINI_API_KEY",
    "OPENAI_API_KEY",
    "LLM_CACHE_ENCRYPTION_KEYS",
  ],
  "wrangler.payments.jsonc": ["PAYMENT_PROVIDER_API_KEY"],
  "wrangler.payouts.jsonc": [],
  "wrangler.exports.jsonc": [],
  "wrangler.cohorts.jsonc": [],
  "wrangler.analytics.jsonc": ["ANALYTICS_API_TOKEN"],
  "wrangler.analytics-cost.jsonc": ["ANALYTICS_API_TOKEN"],
  "wrangler.analytics-stream.jsonc": ["ANALYTICS_API_TOKEN"],
  "wrangler.analytics-doc-ingestion.jsonc": ["ANALYTICS_API_TOKEN"],
  "wrangler.analytics-queue.jsonc": ["ANALYTICS_API_TOKEN"],
  "wrangler.analytics-smoke.jsonc": ["ANALYTICS_API_TOKEN"],
  "wrangler.second-opinion.jsonc": [
    "API_AUTH_TOKEN",
    "GEMINI_API_KEY",
    "OPENAI_API_KEY",
  ],
  "wrangler.trials.jsonc": [
    "GEMINI_API_KEY",
    "OPENAI_API_KEY",
    "LLM_CACHE_ENCRYPTION_KEYS",
  ],
};

async function main() {
  const { env, production, dryRun, varsFile } = parseArgs(
    process.argv.slice(2),
  );

  const manifest = await loadManifest();
  const devVars = await loadDevVars(varsFile);
  const wranglerConfigs = findWranglerConfigs();
  if (wranglerConfigs.length === 0) {
    throw new Error("No wrangler*.jsonc files found to receive secrets.");
  }

  const secrets = manifest.secrets ?? [];
  if (secrets.length === 0) {
    console.log("No secrets defined in the manifest.");
    return;
  }

  const missing = [];
  for (const entry of secrets) {
    if (!devVars.has(entry.name) || devVars.get(entry.name) === "") {
      missing.push(entry.name);
    }
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing secrets in ${varsFile}: ${missing.join(", ")}. Fill them before pushing.`,
    );
  }

  if (
    env === "staging" &&
    devVars.get("STRIPE_SECRET_KEY")?.startsWith("sk_live_")
  ) {
    throw new Error(
      "Refusing to push a live Stripe secret key to staging; use a test key.",
    );
  }

  console.log(
    `\n🔐 Pushing secrets to ${production ? "production" : env} workers...\n`,
  );

  let totalPushed = 0;
  for (const config of wranglerConfigs) {
    const workerSecrets = WORKER_SECRETS[config] ?? [];

    if (workerSecrets.length === 0) {
      console.log(`⏭️  Skipping ${config} (no secrets required)\n`);
      continue;
    }

    console.log(`📦 ${config} (${workerSecrets.length} secrets)`);

    for (const secretName of workerSecrets) {
      const value = devVars.get(secretName);
      if (!value) {
        console.warn(`   ⚠️  Skipping ${secretName} (not found in ${varsFile})`);
        continue;
      }
      if (value === toPlaceholder(secretName)) {
        throw new Error(
          `Secret ${secretName} still has a placeholder value in ${varsFile}. Update it before pushing.`,
        );
      }
      await pushSecret(secretName, value, env, config, dryRun);
      totalPushed++;
    }

    console.log("");
  }

  console.log(
    `\n✅ Successfully pushed ${totalPushed} secret${totalPushed !== 1 ? "s" : ""} across ${wranglerConfigs.length} worker${wranglerConfigs.length !== 1 ? "s" : ""}`,
  );
}

if (import.meta.url === new URL(process.argv[1], "file:").href) {
  main().catch((error) => {
    console.error("Failed to push secrets", error);
    process.exitCode = 1;
  });
}
