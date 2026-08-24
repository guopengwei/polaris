#!/usr/bin/env node

import { execFile } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";

import { hashPassword } from "better-auth/crypto";

import { createQaPassword } from "./shared.mjs";

const execFileAsync = promisify(execFile);
const scriptPath = fileURLToPath(import.meta.url);
const projectRoot = dirname(dirname(dirname(scriptPath)));
const statePath = join(projectRoot, ".wrangler", "staging-bootstrap.json");

const PATIENT_ID = "nt2AZZSr3ci6OWUpEG38f7GZwUBJ01CZ";
const CAREGIVER_ID = "caregiver_123456789";
const ADMIN_ID = "admin_ops_staging";
const PROXY_PATIENT_ID = "qa_proxy_patient_staging";

function escapeSql(value) {
  return value.replaceAll("'", "''");
}

function accountSql({ id, email, userId, hashedPassword, nowSeconds }) {
  return `
INSERT INTO account (
  id, issuer, accountId, providerId, userId, accessToken, refreshToken, idToken,
  accessTokenExpiresAt, refreshTokenExpiresAt, scope, password, createdAt,
  updatedAt
) VALUES (
  '${escapeSql(id)}', 'local:credential', '${escapeSql(userId)}', 'credential',
  '${escapeSql(userId)}', NULL, NULL, NULL, NULL, NULL, NULL,
  '${escapeSql(hashedPassword)}', ${nowSeconds}, ${nowSeconds}
);`;
}

export function buildQaFixtureSql({ hashedPassword, nowSeconds }) {
  return `
PRAGMA foreign_keys = ON;

DELETE FROM session WHERE userId IN (
  '${PATIENT_ID}', '${CAREGIVER_ID}', '${ADMIN_ID}'
);
DELETE FROM account WHERE userId IN (
  '${PATIENT_ID}', '${CAREGIVER_ID}', '${ADMIN_ID}'
);

UPDATE "user" SET
  name = 'QA Patient',
  email = 'qa.patient@staging.invalid',
  emailVerified = 1,
  role = 'patient',
  preferredLanguage = 'en',
  is_proxy = 0,
  proxy_owner_id = NULL,
  banned = 0,
  banReason = NULL,
  banExpires = NULL,
  updatedAt = ${nowSeconds}
WHERE id = '${PATIENT_ID}';

UPDATE "user" SET
  name = 'QA Caregiver',
  email = 'qa.caregiver@staging.invalid',
  emailVerified = 1,
  role = 'caregiver_support',
  preferredLanguage = 'en',
  is_proxy = 0,
  is_professional = 1,
  professional_granted_by = '${ADMIN_ID}',
  professional_granted_at = ${nowSeconds},
  proxy_owner_id = NULL,
  banned = 0,
  banReason = NULL,
  banExpires = NULL,
  updatedAt = ${nowSeconds}
WHERE id = '${CAREGIVER_ID}';

INSERT INTO "user" (
  id, name, email, emailVerified, image, role, preferredLanguage,
  is_proxy, is_professional, professional_granted_by,
  professional_granted_at, proxy_owner_id, banned, banReason, banExpires,
  createdAt, updatedAt
) VALUES (
  '${ADMIN_ID}', 'QA Administrator', 'qa.admin@staging.invalid', 1, NULL,
  'admin', 'en', 0, 0, NULL, NULL, NULL, 0, NULL, NULL,
  ${nowSeconds}, ${nowSeconds}
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  email = excluded.email,
  emailVerified = 1,
  role = 'admin',
  preferredLanguage = 'en',
  is_proxy = 0,
  proxy_owner_id = NULL,
  banned = 0,
  banReason = NULL,
  banExpires = NULL,
  updatedAt = ${nowSeconds};

INSERT INTO "user" (
  id, name, email, emailVerified, image, role, preferredLanguage,
  is_proxy, is_professional, professional_granted_by,
  professional_granted_at, proxy_owner_id, banned, banReason, banExpires,
  createdAt, updatedAt
) VALUES (
  '${PROXY_PATIENT_ID}', 'QA Managed Patient',
  'qa.proxy-patient@staging.invalid', 1, NULL, 'patient', 'en', 1, 0,
  NULL, NULL, '${CAREGIVER_ID}', 0, NULL, NULL,
  ${nowSeconds}, ${nowSeconds}
)
ON CONFLICT(id) DO UPDATE SET
  name = excluded.name,
  email = excluded.email,
  emailVerified = 1,
  role = 'patient',
  preferredLanguage = 'en',
  is_proxy = 1,
  proxy_owner_id = '${CAREGIVER_ID}',
  banned = 0,
  banReason = NULL,
  banExpires = NULL,
  updatedAt = ${nowSeconds};

${accountSql({
  id: "qa_patient_account_staging",
  email: "qa.patient@staging.invalid",
  userId: PATIENT_ID,
  hashedPassword,
  nowSeconds,
})}
${accountSql({
  id: "qa_caregiver_account_staging",
  email: "qa.caregiver@staging.invalid",
  userId: CAREGIVER_ID,
  hashedPassword,
  nowSeconds,
})}
${accountSql({
  id: "qa_admin_account_staging",
  email: "qa.admin@staging.invalid",
  userId: ADMIN_ID,
  hashedPassword,
  nowSeconds,
})}

UPDATE care_team_members SET
  member_email = 'qa.caregiver@staging.invalid',
  member_name = 'QA Caregiver',
  updated_at = ${nowSeconds}
WHERE id = 'ctm_001';

INSERT INTO patient_profiles (
  patient_id, preferred_name, date_of_birth, primary_diagnosis,
  diagnosis_stage, care_facility, oncology_lead, metadata,
  care_plan_version, created_at, updated_at
) VALUES (
  '${PROXY_PATIENT_ID}', 'QA Managed Patient', '1969-04-18',
  'Stage II breast cancer', 'II', 'Polaris Staging Clinic',
  'Dr. Staging Clinician', '{"language":"en","synthetic":true}', 1,
  ${nowSeconds}, ${nowSeconds}
)
ON CONFLICT(patient_id) DO UPDATE SET
  preferred_name = excluded.preferred_name,
  date_of_birth = excluded.date_of_birth,
  primary_diagnosis = excluded.primary_diagnosis,
  diagnosis_stage = excluded.diagnosis_stage,
  care_facility = excluded.care_facility,
  oncology_lead = excluded.oncology_lead,
  metadata = excluded.metadata,
  updated_at = ${nowSeconds};

`;
}

async function main() {
  let state;
  try {
    state = JSON.parse(await readFile(statePath, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") {
      throw new Error(
        "Run `pnpm staging:bootstrap-secrets` before seeding QA users.",
      );
    }
    throw error;
  }
  if (typeof state.qaPassword !== "string" || state.qaPassword.length < 16) {
    throw new Error("The staging bootstrap state has no valid QA password.");
  }
  if (state.qaPassword.length > 32) {
    state.qaPassword = createQaPassword();
    await writeFile(statePath, `${JSON.stringify(state, null, 2)}\n`, {
      mode: 0o600,
    });
  }

  const hashedPassword = await hashPassword(state.qaPassword);
  const sql = buildQaFixtureSql({
    hashedPassword,
    nowSeconds: Math.floor(Date.now() / 1000),
  });
  const tempDirectory = await mkdtemp(join(tmpdir(), "polaris-staging-qa-"));
  const sqlPath = join(tempDirectory, "qa-users.sql");
  await writeFile(sqlPath, sql, { mode: 0o600 });
  try {
    await execFileAsync(
      "pnpm",
      [
        "exec",
        "wrangler",
        "d1",
        "execute",
        "DB",
        "--remote",
        "--env",
        "staging",
        "--config",
        "wrangler.jsonc",
        "--file",
        sqlPath,
      ],
      {
        cwd: projectRoot,
        env: { ...process.env, WRANGLER_LOG_PATH: ".wrangler/logs" },
        maxBuffer: 10 * 1024 * 1024,
      },
    );
  } finally {
    await rm(tempDirectory, { recursive: true, force: true });
  }

  console.log("Remote staging QA accounts are ready:");
  console.log("  qa.patient@staging.invalid");
  console.log("  qa.caregiver@staging.invalid");
  console.log("  qa.admin@staging.invalid");
  console.log(
    "The shared password remains only in .wrangler/staging-bootstrap.json.",
  );
}

if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
