#!/usr/bin/env node

import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { hashPassword } from "better-auth/crypto";

const execFileAsync = promisify(execFile);

const __filename = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(__filename)));
const defaultsPath = join(
  projectRoot,
  "app",
  "lib",
  "auth",
  "admin-defaults.json",
);

export function parseArgs(argv) {
  const result = {};
  for (let index = 0; index < argv.length; index += 1) {
    const raw = argv[index];
    if (!raw.startsWith("--")) continue;
    const normalized = raw.replace(/^--/, "");
    const [flag, ...rest] = normalized.split("=");
    if (!flag) continue;
    let value = "true";
    if (rest.length > 0) {
      value = rest.join("=");
    } else if (argv[index + 1] && !argv[index + 1].startsWith("--")) {
      value = argv[index + 1];
      index += 1;
    }
    result[flag] = value;
  }
  return result;
}

export function escapeSql(value) {
  return value.replace(/'/g, "''");
}

function usage() {
  console.log(`Create or reset the default Polaris admin account.

Usage:
  pnpm db:create-admin [--email=user@example.com] --password=secret
                       [--name="Polaris Admin"] [--id=admin_user_default]
                       [--accountId=admin_account_credential]
                       [--binding=DB] [--remote] [--env=staging]
                       [--profile=prod-profile] [--config=wrangler.jsonc]

Email, name, and ids default to values from app/lib/auth/admin-defaults.json.
Provide the password explicitly via --password or ADMIN_PASSWORD.
Use --remote for the default remote database, or --env for a named Wrangler environment.`);
}

export async function loadDefaults() {
  const raw = await readFile(defaultsPath, "utf8");
  return JSON.parse(raw);
}

export function resolveAdminConfig(args, defaults, env = process.env) {
  const email =
    args.email ?? env.ADMIN_EMAIL ?? defaults.email ?? "admin@example.com";
  const password = args.password ?? env.ADMIN_PASSWORD;
  const name = args.name ?? env.ADMIN_NAME ?? defaults.name ?? "Polaris Admin";
  const userId =
    args.id ?? env.ADMIN_USER_ID ?? defaults.id ?? "admin_user_default";
  const accountRowId =
    args.accountId ?? env.ADMIN_ACCOUNT_ROW_ID ?? "admin_account_credential";
  const binding = args.binding ?? "DB";
  const namedEnv = args.env && args.env !== "production" ? args.env : undefined;
  const remote = args.remote === "true" || Boolean(args.env);
  const profile = args.profile;
  const config = args.config;

  return {
    email,
    password,
    name,
    userId,
    accountRowId,
    binding,
    namedEnv,
    remote,
    profile,
    config,
  };
}

export function buildAdminSqlStatements({
  email,
  name,
  userId,
  accountRowId,
  hashedPassword,
  nowSeconds,
}) {
  const userStatement = `INSERT INTO "user" (
  id,
  name,
  email,
  emailVerified,
  image,
  role,
  banned,
  banReason,
  banExpires,
  createdAt,
  updatedAt
) VALUES (
  '${escapeSql(userId)}',
  '${escapeSql(name)}',
  '${escapeSql(email)}',
  1,
  NULL,
  'admin',
  0,
  NULL,
  NULL,
  ${nowSeconds},
  ${nowSeconds}
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  email = excluded.email,
  emailVerified = excluded.emailVerified,
  role = 'admin',
  banned = 0,
  banReason = NULL,
  banExpires = NULL,
  updatedAt = ${nowSeconds};`;

  const accountStatement = `INSERT INTO account (
  id,
  issuer,
  accountId,
  providerId,
  userId,
  accessToken,
  refreshToken,
  idToken,
  accessTokenExpiresAt,
  refreshTokenExpiresAt,
  scope,
  password,
  createdAt,
  updatedAt
) VALUES (
  '${escapeSql(accountRowId)}',
  'local:credential',
  '${escapeSql(userId)}',
  'credential',
  '${escapeSql(userId)}',
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  NULL,
  '${escapeSql(hashedPassword)}',
  ${nowSeconds},
  ${nowSeconds}
)
ON CONFLICT(id) DO UPDATE SET
  accountId = excluded.accountId,
  issuer = excluded.issuer,
  userId = excluded.userId,
  password = excluded.password,
  updatedAt = ${nowSeconds};`;

  const verificationStatement = `SELECT u.id, u.email, u.role, a.providerId
FROM "user" AS u
JOIN account AS a ON a.userId = u.id
WHERE u.id = '${escapeSql(userId)}'
  AND u.email = '${escapeSql(email)}'
  AND u.role = 'admin'
  AND a.id = '${escapeSql(accountRowId)}'
  AND a.providerId = 'credential';`;

  return [userStatement, accountStatement, verificationStatement];
}

export function buildWranglerArgs({
  binding,
  namedEnv,
  remote,
  profile,
  config,
  sqlFilePath,
}) {
  const wranglerArgs = ["exec", "wrangler", "d1", "execute", binding];
  if (namedEnv) {
    wranglerArgs.push("--env", namedEnv);
  } else if (!remote) {
    wranglerArgs.push("--local");
  }
  wranglerArgs.push("--file", sqlFilePath);
  if (profile) {
    wranglerArgs.push("--profile", profile);
  }
  if (config) {
    wranglerArgs.push("--config", config);
  }
  return wranglerArgs;
}

function validateAdminConfig(config) {
  if (!config.email || !config.name || !config.userId) {
    throw new Error(
      "Missing required defaults. Provide --email, --name, and --id.",
    );
  }
  if (!config.password) {
    throw new Error(
      "Provide an admin password explicitly via --password or ADMIN_PASSWORD.",
    );
  }
}

async function writeSqlFile(sql) {
  const tempDirectory = await mkdtemp(join(tmpdir(), "polaris-admin-"));
  const sqlFilePath = join(tempDirectory, "create-admin.sql");
  await writeFile(sqlFilePath, sql, { mode: 0o600 });
  return {
    sqlFilePath,
    async cleanup() {
      await rm(tempDirectory, { recursive: true, force: true });
    },
  };
}

function formatExecError(error) {
  const output =
    (typeof error?.stderr === "string" && error.stderr.trim()) ||
    (typeof error?.stdout === "string" && error.stdout.trim()) ||
    error?.message;
  if (!output) {
    return "Wrangler execution failed without stderr/stdout output.";
  }
  return String(output);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    usage();
    return;
  }

  const defaults = await loadDefaults();
  const adminConfig = resolveAdminConfig(args, defaults);

  try {
    validateAdminConfig(adminConfig);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
    return;
  }

  const hashedPassword = await hashPassword(adminConfig.password);
  const nowSeconds = Math.floor(Date.now() / 1000);
  const statements = buildAdminSqlStatements({
    email: adminConfig.email,
    name: adminConfig.name,
    userId: adminConfig.userId,
    accountRowId: adminConfig.accountRowId,
    hashedPassword,
    nowSeconds,
  });

  try {
    let verificationOutput = "";
    for (const [index, statement] of statements.entries()) {
      const { sqlFilePath, cleanup } = await writeSqlFile(statement);
      try {
        const result = await execFileAsync(
          "pnpm",
          buildWranglerArgs({
            binding: adminConfig.binding,
            namedEnv: adminConfig.namedEnv,
            remote: adminConfig.remote,
            profile: adminConfig.profile,
            config: adminConfig.config,
            sqlFilePath,
          }),
          {
            cwd: projectRoot,
            env: {
              ...process.env,
              WRANGLER_LOG_PATH: ".wrangler/logs",
            },
            maxBuffer: 10 * 1024 * 1024,
          },
        );
        if (index === statements.length - 1) {
          verificationOutput = result.stdout;
        }
      } finally {
        await cleanup();
      }
    }
    if (!verificationOutput.includes(adminConfig.userId)) {
      throw new Error("admin_provisioning_verification_failed");
    }
    console.log(`✅ Admin account ready for ${adminConfig.email}.`);
  } catch (error) {
    console.error("Failed to create admin account.");
    console.error(formatExecError(error));
    process.exitCode = 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === __filename) {
  main().catch((error) => {
    console.error("Unexpected error while creating admin account.", error);
    process.exitCode = 1;
  });
}
