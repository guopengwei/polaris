#!/usr/bin/env node

import { execFile, spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { createQaPassword } from "./shared.mjs";

const execFileAsync = promisify(execFile);
const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(scriptPath)));
const statePath = join(projectRoot, ".wrangler", "staging-bootstrap.json");

export const STAGING_SECRET_ASSIGNMENTS = Object.freeze({
  "wrangler.jsonc": [
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "LLM_CACHE_ENCRYPTION_KEYS",
    "API_AUTH_TOKEN",
  ],
  "wrangler.ai.jsonc": ["LLM_CACHE_ENCRYPTION_KEYS", "API_AUTH_TOKEN"],
  "wrangler.analytics-cost.jsonc": [],
  "wrangler.analytics-doc-ingestion.jsonc": [],
  "wrangler.analytics-queue.jsonc": [],
  "wrangler.analytics-smoke.jsonc": [],
  "wrangler.analytics-stream.jsonc": [],
  "wrangler.analytics.jsonc": [],
  "wrangler.cleanup.jsonc": [],
  "wrangler.cohorts.jsonc": [],
  "wrangler.deep-search.jsonc": [],
  "wrangler.doc.jsonc": [],
  "wrangler.exports.jsonc": [],
  "wrangler.gemini-proxy.jsonc": ["PROXY_API_TOKEN"],
  "wrangler.guideline.jsonc": ["API_AUTH_TOKEN"],
  "wrangler.molecular-tumor-board.jsonc": [],
  "wrangler.notifications.jsonc": [
    "BETTER_AUTH_SECRET",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "LLM_CACHE_ENCRYPTION_KEYS",
  ],
  "wrangler.payments.jsonc": [],
  "wrangler.payouts.jsonc": [],
  "wrangler.pdf.jsonc": [],
  "wrangler.pro-reports.jsonc": [],
  "wrangler.second-opinion.jsonc": ["API_AUTH_TOKEN"],
  "wrangler.trials.jsonc": ["LLM_CACHE_ENCRYPTION_KEYS"],
});

export const STAGING_DISABLED_PROVIDER_SECRETS = Object.freeze(
  Object.fromEntries(
    Object.keys(STAGING_SECRET_ASSIGNMENTS).map((config) => [
      config,
      ["OPENAI_API_KEY"],
    ]),
  ),
);

export function createBootstrapState(random = randomBytes) {
  const disabledToken = random(24).toString("base64url");
  return {
    version: 1,
    createdAt: new Date().toISOString(),
    qaPassword: createQaPassword(random),
    secrets: {
      BETTER_AUTH_SECRET: random(48).toString("base64url"),
      GOOGLE_CLIENT_ID: "staging-disabled.apps.googleusercontent.com",
      GOOGLE_CLIENT_SECRET: `staging-disabled-${disabledToken}`,
      LLM_CACHE_ENCRYPTION_KEYS: `1:${random(32).toString("base64")}`,
      API_AUTH_TOKEN: random(32).toString("base64url"),
      PROXY_API_TOKEN: random(32).toString("base64url"),
    },
  };
}

export function buildSecretPayload(config, state) {
  const names = STAGING_SECRET_ASSIGNMENTS[config];
  if (!names) {
    throw new Error(`No staging secret assignment exists for ${config}.`);
  }
  return Object.fromEntries(
    names.map((name) => {
      const value = state.secrets[name];
      if (!value) {
        throw new Error(`Staging bootstrap state is missing ${name}.`);
      }
      return [name, value];
    }),
  );
}

async function loadOrCreateState() {
  try {
    return JSON.parse(await readFile(statePath, "utf8"));
  } catch (error) {
    if (error?.code !== "ENOENT") {
      throw error;
    }
    const state = createBootstrapState();
    await mkdir(dirname(statePath), { recursive: true });
    await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`, {
      mode: 0o600,
    });
    return state;
  }
}

function pushSecrets(config, payload) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(
      "pnpm",
      [
        "exec",
        "wrangler",
        "secret",
        "bulk",
        "--config",
        config,
        "--env",
        "staging",
      ],
      {
        cwd: projectRoot,
        env: {
          ...process.env,
          WRANGLER_LOG_PATH: ".wrangler/logs",
        },
        stdio: ["pipe", "inherit", "inherit"],
      },
    );
    child.once("error", reject);
    child.once("exit", (code) => {
      if (code === 0) {
        resolvePromise();
      } else {
        reject(new Error(`wrangler secret bulk failed for ${config}.`));
      }
    });
    child.stdin.end(JSON.stringify(payload));
  });
}

function wranglerEnvironment() {
  return {
    ...process.env,
    WRANGLER_LOG_PATH: ".wrangler/logs",
  };
}

async function listSecretNames(config) {
  try {
    const { stdout } = await execFileAsync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "secret",
        "list",
        "--format",
        "json",
        "--config",
        config,
        "--env",
        "staging",
      ],
      {
        cwd: projectRoot,
        env: wranglerEnvironment(),
        maxBuffer: 10 * 1024 * 1024,
      },
    );
    const secrets = JSON.parse(stdout);
    return new Set(secrets.map((secret) => secret.name));
  } catch (error) {
    const output = `${error?.stdout ?? ""}\n${error?.stderr ?? ""}`;
    if (/could not find|not found|does not exist/iu.test(output)) {
      return new Set();
    }
    throw error;
  }
}

async function deleteDisabledProviderSecrets(config) {
  const disabledNames = STAGING_DISABLED_PROVIDER_SECRETS[config] ?? [];
  if (disabledNames.length === 0) return;

  const existingNames = await listSecretNames(config);
  for (const name of disabledNames) {
    if (!existingNames.has(name)) continue;
    await execFileAsync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "secret",
        "delete",
        name,
        "--config",
        config,
        "--env",
        "staging",
      ],
      {
        cwd: projectRoot,
        env: wranglerEnvironment(),
        maxBuffer: 10 * 1024 * 1024,
      },
    );
    console.log(`Deleted disabled ${name} from ${config} (staging).`);
  }
}

async function main() {
  const state = await loadOrCreateState();
  for (const config of Object.keys(STAGING_SECRET_ASSIGNMENTS)) {
    const payload = buildSecretPayload(config, state);
    if (Object.keys(payload).length > 0) {
      console.log(
        `Setting ${Object.keys(payload).join(", ")} for ${config} (staging).`,
      );
      await pushSecrets(config, payload);
    }
    await deleteDisabledProviderSecrets(config);
  }
  console.log(
    "Staging-only secrets are ready. OpenAI fallback credentials remain deliberately disabled.",
  );
}

if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
