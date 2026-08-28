import { createHash } from "node:crypto";

const PHASES = ["inventory", "archive", "regenerate", "promote", "verify"];
const MAX_GENERATION_UNITS = 10;
const MAX_CONCURRENCY = 2;

function escapeSql(value) {
  return String(value).replaceAll("'", "''");
}

function sqlText(value) {
  return `'${escapeSql(value)}'`;
}

function seconds(date) {
  return Math.floor(date.getTime() / 1000);
}

function boundedLimit(limit) {
  if (!Number.isSafeInteger(limit) || limit < 1) return MAX_GENERATION_UNITS;
  return Math.min(limit, MAX_GENERATION_UNITS);
}

function stableItemId(type, id) {
  return `rework:v3:${type}:${id}`;
}

function sha256(value) {
  return createHash("sha256").update(value).digest("hex");
}

const ARTIFACT_TABLES = Object.freeze({
  guideline_recommendation: "guideline_jobs",
  guideline_analysis: "guideline_jobs",
  second_opinion: "guideline_jobs",
  trial_matching: "trial_matching_jobs",
  molecular_tumor_board: "molecular_tumor_board_reports",
  run_all: "run_all_runs",
  current_run_all: "patient_context_snapshots",
});

const INVENTORY_SELECTS = {
  guideline: `select 'guideline_recommendation' as artifact_type, id as artifact_id,
    patient_id, context_hash as snapshot_hash, null as snapshot_id,
    json_array(pdf_key) as r2_keys,
    json_object('language', language, 'limit', json_extract(payload, '$.limit')) as parameters
  from guideline_jobs where type = 'recommendation'
  union all
  select 'guideline_analysis', id, patient_id, context_hash, null,
    json_array(pdf_key),
    json_object('language', language, 'guidelineId', guideline_id,
      'audience', audience, 'resultId', result_id)
    from guideline_jobs where type = 'analysis'
  union all
  select 'second_opinion', id, patient_id, context_hash, null,
    json_array(pdf_key),
    json_object('language', language, 'guidelineId', guideline_id,
      'questions', json_extract(payload, '$.questions'),
      'questionHash', question_hash, 'resultId', result_id)
    from guideline_jobs where type = 'second-opinion'
  union all
  select 'trial_matching', id, patient_id, context_hash, snapshot_id,
    json_array(json_extract(report_manifest, '$.pdfKey')),
    json_object('language', language, 'assessmentLimit', assessment_limit)
    from trial_matching_jobs`,
  other: `select 'molecular_tumor_board' as artifact_type, id as artifact_id,
    patient_id, input_hash as snapshot_hash, null as snapshot_id,
    json_array(pdf_key) as r2_keys,
    json_object('language', language, 'pathologyDocumentId', pathology_document_id,
      'genomicsDocumentId', genomics_document_id) as parameters
    from molecular_tumor_board_reports
  union all
  select 'run_all', id, patient_id, patient_snapshot_hash, patient_snapshot_id,
    json_array(), json_object('language', language) from run_all_runs
  union all
  select 'current_run_all', snapshot.id, snapshot.patient_id,
    snapshot.input_hash, snapshot.id, json_array(),
    json_object('snapshotSchemaVersion', snapshot.schema_version)
  from patient_context_snapshots as snapshot
  where snapshot.schema_version = 3 and snapshot.id = (
    select latest.id from patient_context_snapshots as latest
    where latest.patient_id = snapshot.patient_id
    order by latest.generated_at desc, latest.created_at desc, latest.id desc
    limit 1
  )`,
};

export function buildClinicalReworkInventorySql({
  patientId,
  limit,
  group = "guideline",
}) {
  const patientFilter = patientId
    ? `where inventory.patient_id = ${sqlText(patientId)}`
    : "";
  return `with inventory as (
${INVENTORY_SELECTS[group] ?? INVENTORY_SELECTS.guideline}
)
select inventory.*, snapshot.id as resolved_snapshot_id,
  payment.id as payment_record_id
from inventory
left join patient_context_snapshots as snapshot
  on snapshot.patient_id = inventory.patient_id
 and snapshot.input_hash = inventory.snapshot_hash
left join job_payment_records as payment
  on payment.job_id = inventory.artifact_id
${patientFilter}
${patientFilter ? "  and" : "where"} not exists (
  select 1 from clinical_rework_items as existing
  where existing.artifact_type = inventory.artifact_type
    and existing.artifact_id = inventory.artifact_id
)
order by ${patientId ? `case when inventory.patient_id = ${sqlText(patientId)} then 0 else 1 end,` : ""}
  inventory.artifact_type, inventory.artifact_id
limit ${boundedLimit(limit)};`;
}

function buildInventoryWriteSql(rows, input) {
  const now = seconds(input.now);
  const batchMetadata = JSON.stringify({ contractVersion: 3 });
  const statements = [
    `insert into clinical_rework_batches (
      id, resolver_version, phase, status, admin_user_id, patient_id,
      item_count, metadata, created_at, updated_at
    ) values (
      ${sqlText(input.batchId)}, 3, 'inventory', 'processing',
      ${sqlText(input.adminUserId)}, ${input.patientId ? sqlText(input.patientId) : "null"},
      0, ${sqlText(batchMetadata)}, ${now}, ${now}
    ) on conflict(id) do nothing`,
  ];
  for (const row of rows) {
    const archiveId = stableItemId(row.artifact_type, row.artifact_id);
    statements.push(`insert into clinical_rework_items (
      id, batch_id, artifact_type, artifact_id, patient_id,
      original_snapshot_id, original_snapshot_hash, original_payment_record_id,
      archive_id, referenced_r2_keys, original_parameters, replacement_id,
      state, attempts, created_at, updated_at
    ) values (
      ${sqlText(archiveId)}, ${sqlText(input.batchId)},
      ${sqlText(row.artifact_type)}, ${sqlText(row.artifact_id)},
      ${sqlText(row.patient_id)},
      ${(row.snapshot_id ?? row.resolved_snapshot_id) ? sqlText(row.snapshot_id ?? row.resolved_snapshot_id) : "null"},
      ${row.snapshot_hash ? sqlText(row.snapshot_hash) : "null"},
      ${row.payment_record_id ? sqlText(row.payment_record_id) : "null"},
      ${sqlText(archiveId)}, ${sqlText(row.r2_keys ?? "[]")},
      ${sqlText(row.parameters ?? "{}")}, ${sqlText(`${archiveId}:replacement`)},
      'inventoried', 0, ${now}, ${now}
    ) on conflict(id) do nothing`);
  }
  statements.push(`update clinical_rework_batches set
    item_count = (select count(*) from clinical_rework_items where batch_id = ${sqlText(input.batchId)}),
    status = 'completed', updated_at = ${now}
    where id = ${sqlText(input.batchId)}`);
  return `${statements.join(";\n")};`;
}

function buildPhaseItemsSql(batchId, states, limit) {
  return `select * from clinical_rework_items
where batch_id = ${sqlText(batchId)}
  and state in (${states.map(sqlText).join(", ")})
order by case when artifact_type in ('run_all', 'current_run_all') then 1 else 0 end,
  created_at, id
limit ${boundedLimit(limit)};`;
}

async function assertPriorPhaseComplete(db, batchId, phase) {
  const index = PHASES.indexOf(phase);
  if (index <= 0) return;
  const acceptable = {
    archive: [
      "inventoried",
      "archived",
      "regenerating",
      "validated",
      "promoted",
      "verified",
      "manual_source_unavailable",
    ],
    regenerate: [
      "archived",
      "regenerating",
      "validated",
      "promoted",
      "verified",
      "manual_source_unavailable",
    ],
    promote: ["validated", "promoted", "verified", "manual_source_unavailable"],
    verify: ["promoted", "verified", "manual_source_unavailable"],
  }[phase];
  const rows = await db.query(`select count(*) as blocked_count
from clinical_rework_items where batch_id = ${sqlText(batchId)}
and state not in (${acceptable.map(sqlText).join(", ")});`);
  if (Number(rows[0]?.blocked_count ?? 0) > 0) {
    throw new Error(`clinical_rework_prior_phase_incomplete:${phase}`);
  }
}

async function mapConcurrent(items, concurrency, operation) {
  let cursor = 0;
  const workers = Array.from(
    { length: Math.min(concurrency, items.length) },
    async () => {
      while (cursor < items.length) {
        const item = items[cursor];
        cursor += 1;
        if (item) await operation(item);
      }
    },
  );
  await Promise.all(workers);
}

function artifactSelect(item) {
  const table = ARTIFACT_TABLES[item.artifact_type];
  if (!table) throw new Error("clinical_rework_artifact_type_invalid");
  return `select * from ${table} where id = ${sqlText(item.artifact_id)} limit 1;`;
}

async function archiveItem(input, item) {
  const [row] = await input.db.query(artifactSelect(item));
  if (!row) {
    await markManual(input, item, "manual_source_unavailable");
    return;
  }
  const companionRows = [];
  if (item.artifact_type === "guideline_analysis" && row.result_id) {
    companionRows.push(
      ...(await input.db.query(
        `select * from guideline_analysis_runs where id = ${sqlText(row.result_id)} limit 1;`,
      )),
    );
  }
  if (item.artifact_type === "second_opinion" && row.result_id) {
    companionRows.push(
      ...(await input.db.query(
        `select * from second_opinion_reports where id = ${sqlText(row.result_id)} limit 1;`,
      )),
    );
  }
  const envelope = JSON.stringify({
    archiveVersion: 1,
    archiveId: item.archive_id,
    artifactType: item.artifact_type,
    artifactId: item.artifact_id,
    patientId: item.patient_id,
    originalSnapshotId: item.original_snapshot_id,
    originalSnapshotHash: item.original_snapshot_hash,
    originalPaymentRecordId: item.original_payment_record_id,
    referencedR2Keys: JSON.parse(item.referenced_r2_keys ?? "[]").filter(
      Boolean,
    ),
    row,
    companionRows,
  });
  const checksum = sha256(envelope);
  const key = `clinical-rework/v3/${item.artifact_type}/${item.artifact_id}.json`;
  await input.archive.put(
    key,
    envelope,
    JSON.parse(item.referenced_r2_keys ?? "[]"),
  );
  const stored = await input.archive.get(key);
  if (typeof stored !== "string" || sha256(stored) !== checksum) {
    throw new Error("clinical_rework_archive_checksum_mismatch");
  }
  const now = seconds(input.now);
  await input.db.query(`update clinical_rework_items set
    archive_r2_key = ${sqlText(key)}, archive_checksum = ${sqlText(checksum)},
    state = 'archived', error_code = null, updated_at = ${now}
    where id = ${sqlText(item.id)} and state = 'inventoried';`);
}

async function markManual(input, item, code) {
  await input.db.query(`update clinical_rework_items set
    state = 'manual_source_unavailable', error_code = ${sqlText(code)},
    updated_at = ${seconds(input.now)}
    where id = ${sqlText(item.id)};`);
}

async function regenerateItem(input, item) {
  if (!item.archive_checksum || !item.archive_r2_key) {
    throw new Error("clinical_rework_archive_required");
  }
  if (
    item.artifact_type !== "molecular_tumor_board" &&
    !item.original_snapshot_id
  ) {
    await markManual(input, item, "manual_source_unavailable");
    return;
  }
  const paymentId = `${item.replacement_id}:payment`;
  const now = seconds(input.now);
  await input.db.query(`insert into job_payment_records (
    id, user_id, service_type, job_id, payment_status, credits_charged,
    metadata, created_at, updated_at
  ) values (
    ${sqlText(paymentId)}, ${sqlText(item.patient_id)}, ${sqlText(item.artifact_type)},
    ${sqlText(item.replacement_id)}, 'free_admin', 0,
    ${sqlText(JSON.stringify({ reworkItemId: item.id, originalArtifactId: item.artifact_id }))},
    ${now}, ${now}
  ) on conflict(id) do nothing;`);
  const result = await input.generator.regenerate({
    ...item,
    paymentRecordId: paymentId,
    parameters: JSON.parse(item.original_parameters ?? "{}"),
    force: true,
    hidden: true,
  });
  const state = result?.validated ? "validated" : "regenerating";
  await input.db.query(`update clinical_rework_items set
    replacement_payment_record_id = ${sqlText(paymentId)}, state = ${sqlText(state)},
    attempts = attempts + 1, error_code = null, updated_at = ${now}
    where id = ${sqlText(item.id)} and state in ('archived', 'regenerating');`);
}

async function promoteItem(input, item) {
  const result = await input.generator.promote({ ...item, guarded: true });
  if (!result?.promoted)
    throw new Error("clinical_rework_guarded_promotion_failed");
  await input.db.query(`update clinical_rework_items set state = 'promoted',
    completed_at = ${seconds(input.now)}, updated_at = ${seconds(input.now)}
    where id = ${sqlText(item.id)} and state = 'validated'
      and archive_checksum is not null and archive_r2_key is not null;`);
}

async function verifyItem(input, item) {
  const result = await input.generator.verify(item);
  if (!result?.verified) throw new Error("clinical_rework_verification_failed");
  await input.db.query(`update clinical_rework_items set state = 'verified',
    updated_at = ${seconds(input.now)} where id = ${sqlText(item.id)}
    and state = 'promoted';`);
}

export async function runClinicalHistoryRework(input) {
  const phase = input.phase ?? "inventory";
  if (!PHASES.includes(phase)) throw new Error("clinical_rework_phase_invalid");
  const limit = boundedLimit(input.limit);
  const report = {
    mode: input.write ? "write" : "dry-run",
    phase,
    batchId: input.batchId,
    candidateCount: 0,
    processedCount: 0,
  };
  if (phase === "inventory") {
    const groupedRows = [];
    for (const group of ["guideline", "other"]) {
      groupedRows.push(
        await input.db.query(
          buildClinicalReworkInventorySql({
            patientId: input.patientId,
            limit,
            group,
          }),
        ),
      );
    }
    const rows = groupedRows
      .flat()
      .sort((left, right) => {
        if (input.patientId) {
          const patientOrder =
            Number(right.patient_id === input.patientId) -
            Number(left.patient_id === input.patientId);
          if (patientOrder !== 0) return patientOrder;
        }
        return `${left.artifact_type}:${left.artifact_id}`.localeCompare(
          `${right.artifact_type}:${right.artifact_id}`,
        );
      })
      .slice(0, limit);
    report.candidateCount = rows.length;
    if (!input.write) return report;
    if (!input.adminUserId || !input.batchId)
      throw new Error("clinical_rework_admin_and_batch_required");
    await input.db.query(buildInventoryWriteSql(rows, input));
    report.processedCount = rows.length;
    return report;
  }
  if (!input.batchId) throw new Error("clinical_rework_batch_required");
  await assertPriorPhaseComplete(input.db, input.batchId, phase);
  const states = {
    archive: ["inventoried"],
    regenerate: ["archived", "regenerating"],
    promote: ["validated"],
    verify: ["promoted"],
  }[phase];
  const items = await input.db.query(
    buildPhaseItemsSql(input.batchId, states, limit),
  );
  report.candidateCount = items.length;
  if (!input.write) return report;
  if (!input.adminUserId) throw new Error("clinical_rework_admin_required");
  await input.db.query(`update clinical_rework_batches set
    phase = ${sqlText(phase)}, status = 'processing', updated_at = ${seconds(input.now)}
    where id = ${sqlText(input.batchId)};`);
  const operation = {
    archive: archiveItem,
    regenerate: regenerateItem,
    promote: promoteItem,
    verify: verifyItem,
  }[phase];
  await mapConcurrent(items, MAX_CONCURRENCY, (item) => operation(input, item));
  await input.db.query(`update clinical_rework_batches set status = 'completed',
    completed_at = ${seconds(input.now)}, updated_at = ${seconds(input.now)}
    where id = ${sqlText(input.batchId)} and phase = ${sqlText(phase)};`);
  report.processedCount = items.length;
  return report;
}
