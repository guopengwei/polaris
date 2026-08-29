#!/usr/bin/env node

import {
  createWranglerD1Adapter,
  isDirectExecution,
  parseArgs,
  parseLimit,
} from "../run-all/cli.mjs";

function escapeSql(value) {
  return String(value).replaceAll("'", "''");
}

export async function runManageReconfirmation({
  db,
  write = false,
  limit = 100,
  after = "",
  baseUrl = "https://polaris.dpath.ai",
  now = new Date(),
}) {
  const cursor = escapeSql(after);
  const rows = await db.query(`
SELECT pc.id AS relationship_id,
       pc.patient_id,
       pc.caregiver_id,
       p.email AS patient_email,
       EXISTS (
         SELECT 1 FROM support_audit_entries sae
         WHERE sae.id = 'manage-reconfirm:' || pc.id
       ) AS audit_created,
       EXISTS (
         SELECT 1 FROM email_notifications en
         WHERE en.idempotency_key = 'manage-reconfirm:' || pc.id
       ) AS notification_created
FROM patient_caregivers pc
JOIN user p ON p.id = pc.patient_id
WHERE pc.role = 'manage'
  AND pc.status = 'accepted'
  AND pc.deleted_at IS NULL
  AND pc.manage_confirmed_at IS NULL
  AND pc.id > '${cursor}'
ORDER BY pc.id
LIMIT ${limit};
`);

  if (write) {
    const timestamp = Math.floor(now.getTime() / 1000);
    const dashboardUrl = `${baseUrl.replace(/\/$/u, "")}/dashboard/caregivers`;
    for (const row of rows) {
      const relationshipId = escapeSql(row.relationship_id);
      const patientId = escapeSql(row.patient_id);
      const patientEmail = escapeSql(row.patient_email);
      const auditId = `manage-reconfirm:${relationshipId}`;
      const data = escapeSql(
        JSON.stringify({
          patientName: "there",
          caregiverName: "A caregiver",
          caregiverEmail: "your existing caregiver",
          dashboardUrl,
          relationshipId: row.relationship_id,
        }),
      );
      await db.query(`
INSERT OR IGNORE INTO support_audit_entries (
  id, actor_id, patient_id, resource_type, resource_id, action, metadata,
  created_at
)
VALUES (
  '${auditId}', '${patientId}', '${patientId}', 'caregiver_access',
  '${relationshipId}', 'manage_reconfirmation_required',
  '{"source":"manage-reconfirmation-backfill","requestedLevel":"manage"}',
  ${timestamp}
);
INSERT OR IGNORE INTO email_notifications (
  id, to, subject, template, data, priority, scheduled_at, status,
  retry_count, idempotency_key, created_at, updated_at
)
VALUES (
  '${auditId}', '${patientEmail}', 'Review caregiver access',
  'manage_access_request_patient', '${data}', 'normal', ${timestamp},
  'pending', 0, '${auditId}', ${timestamp}, ${timestamp}
);
`);
    }
  }

  return {
    mode: write ? "write" : "report-only",
    count: rows.length,
    nextCursor:
      rows.length === limit ? (rows.at(-1)?.relationship_id ?? null) : null,
    relationships: rows.map((row) => ({
      relationshipId: row.relationship_id,
      patientId: row.patient_id,
      caregiverId: row.caregiver_id,
      auditCreated: Boolean(row.audit_created),
      notificationCreated: Boolean(row.notification_created),
    })),
  };
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  const report = await runManageReconfirmation({
    db: createWranglerD1Adapter({
      database: args.database ?? "DB",
      config: args.config ?? "wrangler.jsonc",
      remote: args.remote === "true",
      environment: args.env,
    }),
    write: args.write === "true",
    limit: parseLimit(args.limit, 100),
    after: args.after ?? "",
    baseUrl: args["base-url"] ?? "https://polaris.dpath.ai",
  });
  process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
}

if (isDirectExecution(import.meta.url)) {
  main().catch((error) => {
    console.error(
      error instanceof Error
        ? error.message
        : "manage_reconfirmation_backfill_failed",
    );
    process.exitCode = 1;
  });
}
