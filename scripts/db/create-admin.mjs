#!/usr/bin/env node

import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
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

function parseArgs(argv) {
  const result = {};
  for (const raw of argv) {
    if (!raw.startsWith("--")) continue;
    const [flag, ...rest] = raw.replace(/^--/, "").split("=");
    if (!flag) continue;
    const value = rest.length > 0 ? rest.join("=") : "true";
    result[flag] = value;
  }
  return result;
}

function escapeSql(value) {
  return value.replace(/'/g, "''");
}

function usage() {
  console.log(`Create or reset the default Polaris admin account.

Usage:
  pnpm db:create-admin [--email=user@example.com] [--password=secret]
                       [--name="Polaris Admin"] [--id=admin_user_default]
                       [--accountId=admin_account_credential]
                       [--binding=DB] [--env=production] [--profile=prod-profile]
                       [--config=wrangler.jsonc]

Options default to values from app/lib/auth/admin-defaults.json. You can also
override via environment variables ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_NAME, and ADMIN_USER_ID.`);
}

async function loadDefaults() {
  const raw = await readFile(defaultsPath, "utf8");
  return JSON.parse(raw);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) {
    usage();
    return;
  }

  const defaults = await loadDefaults();

  const email =
    args.email ??
    process.env.ADMIN_EMAIL ??
    defaults.email ??
    "admin@example.com";
  const password =
    args.password ??
    process.env.ADMIN_PASSWORD ??
    defaults.password ??
    "admin@8899";
  const name =
    args.name ?? process.env.ADMIN_NAME ?? defaults.name ?? "Polaris Admin";
  const userId =
    args.id ?? process.env.ADMIN_USER_ID ?? defaults.id ?? "admin_user_default";
  const accountRowId =
    args.accountId ??
    process.env.ADMIN_ACCOUNT_ROW_ID ??
    "admin_account_credential";
  const binding = args.binding ?? "DB";
  const env = args.env;
  const profile = args.profile;
  const config = args.config;

  if (!email || !password || !name || !userId) {
    console.error(
      "Missing required defaults. Provide --email, --password, --name, and --id.",
    );
    process.exitCode = 1;
    return;
  }

  const hashedPassword = await hashPassword(password);
  const nowSeconds = Math.floor(Date.now() / 1000);

  const sql = `
BEGIN TRANSACTION;

INSERT INTO "user" (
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
  updatedAt = ${nowSeconds};

INSERT INTO account (
  id,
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
  '${escapeSql(email)}',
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
  userId = excluded.userId,
  password = excluded.password,
  updatedAt = ${nowSeconds};

COMMIT;
`;

  const wranglerArgs = ["d1", "execute", binding];
  if (env) {
    wranglerArgs.push("--env", env);
  } else {
    wranglerArgs.push("--local");
  }
  wranglerArgs.push("--command", sql);
  if (profile) {
    wranglerArgs.push("--profile", profile);
  }
  if (config) {
    wranglerArgs.push("--config", config);
  }

  try {
    const { stdout, stderr } = await execFileAsync(
      "wrangler",
      wranglerArgs,
      {
        cwd: projectRoot,
        maxBuffer: 10 * 1024 * 1024,
      },
    );
    if (stdout.trim()) {
      console.log(stdout.trim());
    }
    if (stderr.trim()) {
      console.warn(stderr.trim());
    }
    console.log(
      `✅ Admin account ready (${email}). The password is "${password}". Please rotate it in production.`,
    );
  } catch (error) {
    console.error("Failed to create admin account.");
    if (error.stdout) {
      console.error(error.stdout);
    }
    if (error.stderr) {
      console.error(error.stderr);
    }
    console.error(error);
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error("Unexpected error while creating admin account.", error);
  process.exitCode = 1;
});
