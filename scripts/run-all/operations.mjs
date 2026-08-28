const MAX_BATCH_SIZE = 100;

function boundedLimit(limit) {
  if (!Number.isSafeInteger(limit) || limit < 1) return MAX_BATCH_SIZE;
  return Math.min(limit, MAX_BATCH_SIZE);
}

function escapeSql(value) {
  return String(value).replaceAll("'", "''");
}

function sqlText(value) {
  return `'${escapeSql(value)}'`;
}

function timestampSeconds(value) {
  return Math.floor(value.getTime() / 1000);
}

function priorityOrder(patientId) {
  return patientId
    ? `case when patient_id = ${sqlText(patientId)} then 0 else 1 end, `
    : "";
}

export function buildEmptyGuidelineCandidateSql({ limit, patientId }) {
  return `select
  payment.id as payment_record_id,
  payment.job_id,
  payment.credits_charged,
  payment.user_id,
  recommendation.patient_id
from guideline_jobs as recommendation
join job_payment_records as payment
  on payment.job_id = recommendation.id
 and payment.service_type = 'guideline_recommendation'
where recommendation.type = 'recommendation'
  and recommendation.status = 'completed'
  and payment.payment_status = 'charged'
  and payment.credits_charged > 0
  and json_valid(recommendation.result)
  and (
    (json_type(recommendation.result) = 'array'
      and json_array_length(recommendation.result) = 0)
    or
    (json_type(recommendation.result, '$.recommendations') = 'array'
      and json_array_length(
        json_extract(recommendation.result, '$.recommendations')
      ) = 0)
  )
  and not exists (
    select 1 from credit_transactions as remediation
    where remediation.id = 'remediation:empty-guideline:' || payment.id
  )
order by ${priorityOrder(patientId)}recommendation.completed_at asc
limit ${boundedLimit(limit)};`;
}

function buildEmptyGuidelineApplySql(candidate, adminUserId, now) {
  const paymentId = String(candidate.payment_record_id);
  const transactionId = `remediation:empty-guideline:${paymentId}`;
  const auditId = `audit:${transactionId}`;
  const amount = Number(candidate.credits_charged);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("empty_guideline_remediation_credit_invalid");
  }
  const createdAt = timestampSeconds(now);
  const metadata = JSON.stringify({
    reason: "charged_empty_guideline_recommendation",
    paymentRecordId: paymentId,
  });
  return `insert into credit_transactions (
  id, user_id, type, amount, balance_after, service_type, job_id,
  description, metadata, mutation_mode, created_at
)
select
  ${sqlText(transactionId)}, balance.user_id, 'adjustment', ${amount},
  balance.balance + ${amount}, 'guideline_recommendation',
  ${sqlText(candidate.job_id)},
  'Compensating credit for empty guideline recommendation',
  ${sqlText(metadata)}, 'trigger_v1', ${createdAt}
from credit_balances as balance
where balance.user_id = ${sqlText(candidate.user_id)}
on conflict(id) do nothing;
insert into support_audit_entries (
  id, actor_id, patient_id, resource_type, resource_id, action, metadata,
  created_at
)
select
  ${sqlText(auditId)}, ${sqlText(adminUserId)},
  ${sqlText(candidate.patient_id)}, 'credits', ${sqlText(transactionId)},
  'remediated_empty_guideline_charge', ${sqlText(metadata)}, ${createdAt}
where exists (
  select 1 from credit_transactions where id = ${sqlText(transactionId)}
)
on conflict(id) do nothing;
select
  credit_txn.id as transaction_id,
  credit_txn.user_id,
  credit_txn.amount,
  balance.balance as wallet_balance,
  credit_txn.balance_after
from credit_transactions as credit_txn
join credit_balances as balance on balance.user_id = credit_txn.user_id
where credit_txn.id = ${sqlText(transactionId)};`;
}

export async function runEmptyGuidelineRemediation(input) {
  const limit = boundedLimit(input.limit);
  const candidates = await input.db.query(
    buildEmptyGuidelineCandidateSql({ limit, patientId: input.patientId }),
  );
  const report = {
    mode: input.write ? "write" : "dry-run",
    candidateCount: candidates.length,
    totalCredits: candidates.reduce(
      (total, candidate) => total + Number(candidate.credits_charged ?? 0),
      0,
    ),
    candidateIds: candidates.map((candidate) => candidate.payment_record_id),
    appliedCount: 0,
  };
  if (!input.write || candidates.length === 0) return report;
  if (!input.adminUserId) {
    throw new Error("empty_guideline_remediation_admin_required");
  }

  for (const candidate of candidates) {
    const verification = await input.db.query(
      buildEmptyGuidelineApplySql(
        candidate,
        input.adminUserId,
        input.now ?? new Date(),
      ),
    );
    const row = verification[0];
    if (
      !row ||
      Number(row.amount) !== Number(candidate.credits_charged) ||
      row.user_id !== candidate.user_id ||
      Number(row.wallet_balance) !== Number(row.balance_after)
    ) {
      throw new Error(
        `empty_guideline_remediation_verification_failed:${candidate.payment_record_id}`,
      );
    }
    report.appliedCount += 1;
  }
  return report;
}

export function buildFailedMtbCompensationCandidateSql({ limit, patientId }) {
  const patientFilter = patientId
    ? `and report.patient_id = ${sqlText(patientId)}`
    : "";
  return `select payment.id as payment_record_id, payment.job_id,
  payment.credits_charged, payment.user_id, report.patient_id
from molecular_tumor_board_reports as report
join job_payment_records as payment
  on payment.job_id = report.id
 and payment.service_type = 'molecular_tumor_board'
where report.status = 'failed'
  and payment.payment_status = 'charged'
  and payment.credits_charged > 0
  ${patientFilter}
  and not exists (
    select 1 from credit_transactions as remediation
    where remediation.id = 'remediation:failed-mtb:' || payment.id
  )
order by ${priorityOrder(patientId)}report.completed_at asc
limit ${boundedLimit(limit)};`;
}

function buildFailedMtbCompensationSql(candidate, adminUserId, now) {
  const paymentId = String(candidate.payment_record_id);
  const transactionId = `remediation:failed-mtb:${paymentId}`;
  const auditId = `audit:${transactionId}`;
  const amount = Number(candidate.credits_charged);
  if (!Number.isSafeInteger(amount) || amount <= 0) {
    throw new Error("failed_mtb_compensation_credit_invalid");
  }
  const createdAt = timestampSeconds(now);
  const metadata = JSON.stringify({
    reason: "charged_failed_molecular_tumor_board",
    paymentRecordId: paymentId,
  });
  return `insert into credit_transactions (
  id, user_id, type, amount, balance_after, service_type, job_id,
  description, metadata, mutation_mode, created_at
)
select ${sqlText(transactionId)}, balance.user_id, 'adjustment', ${amount},
  balance.balance + ${amount}, 'molecular_tumor_board',
  ${sqlText(candidate.job_id)}, 'Compensating credit for failed MTB report',
  ${sqlText(metadata)}, 'trigger_v1', ${createdAt}
from credit_balances as balance
where balance.user_id = ${sqlText(candidate.user_id)}
on conflict(id) do nothing;
insert into support_audit_entries (
  id, actor_id, patient_id, resource_type, resource_id, action, metadata,
  created_at
)
select ${sqlText(auditId)}, ${sqlText(adminUserId)},
  ${sqlText(candidate.patient_id)}, 'credits', ${sqlText(transactionId)},
  'compensated_failed_mtb_charge', ${sqlText(metadata)}, ${createdAt}
where exists (select 1 from credit_transactions where id = ${sqlText(transactionId)})
on conflict(id) do nothing;
select transaction.id as transaction_id, transaction.user_id,
  transaction.amount, transaction.balance_after,
  balance.balance as wallet_balance
from credit_transactions as transaction
join credit_balances as balance on balance.user_id = transaction.user_id
where transaction.id = ${sqlText(transactionId)};`;
}

export async function runFailedMtbCompensation(input) {
  const candidates = await input.db.query(
    buildFailedMtbCompensationCandidateSql({
      limit: input.limit,
      patientId: input.patientId,
    }),
  );
  const report = {
    mode: input.write ? "write" : "dry-run",
    candidateCount: candidates.length,
    totalCredits: candidates.reduce(
      (total, candidate) => total + Number(candidate.credits_charged ?? 0),
      0,
    ),
    candidateIds: candidates.map((candidate) => candidate.payment_record_id),
    appliedCount: 0,
  };
  if (!input.write) return report;
  if (!input.adminUserId)
    throw new Error("failed_mtb_compensation_admin_required");
  for (const candidate of candidates) {
    const [verified] = await input.db.query(
      buildFailedMtbCompensationSql(
        candidate,
        input.adminUserId,
        input.now ?? new Date(),
      ),
    );
    if (
      !verified ||
      Number(verified.amount) !== Number(candidate.credits_charged) ||
      verified.user_id !== candidate.user_id ||
      Number(verified.wallet_balance) !== Number(verified.balance_after)
    ) {
      throw new Error(
        `failed_mtb_compensation_verification_failed:${candidate.payment_record_id}`,
      );
    }
    report.appliedCount += 1;
  }
  return report;
}

export function buildSecondOpinionCompletionSql({ limit, patientId }) {
  const patientFilter = patientId
    ? `and failed.patient_id = ${sqlText(patientId)}`
    : "";
  return `select
  dead.id as dead_letter_id,
  replacement.id as replacement_job_id
from integration_dead_letters as dead
join guideline_jobs as failed
  on failed.id = json_extract(dead.payload, '$.jobId')
join guideline_jobs as replacement
  on replacement.id = 'remediation:second-opinion:' || dead.id
join second_opinion_reports as report
  on report.id = replacement.result_id
 and report.status = 'completed'
where dead.queue_name = 'polaris-second-opinion'
  and dead.status = 'pending'
  and replacement.status = 'completed'
  ${patientFilter}
order by dead.created_at asc
limit ${boundedLimit(limit)};`;
}

export function buildSecondOpinionCandidateSql({ limit, patientId }) {
  const patientFilter = patientId
    ? `and failed.patient_id = ${sqlText(patientId)}`
    : "";
  return `select
  dead.id as dead_letter_id,
  failed.id as original_job_id,
  failed.patient_id,
  failed.guideline_id,
  failed.context_hash,
  failed.question_hash,
  failed.language,
  failed.payload as job_payload,
  payment.user_id as payment_user_id,
  replacement.id as replacement_job_id,
  replacement.status as replacement_status
from integration_dead_letters as dead
join guideline_jobs as failed
  on failed.id = json_extract(dead.payload, '$.jobId')
join job_payment_records as payment
  on payment.job_id = failed.id
 and payment.service_type = 'second_opinion'
join guideline_analysis_runs as analysis
  on analysis.id = json_extract(failed.payload, '$.analysisRunId')
join patient_context_snapshots as latest_snapshot
  on latest_snapshot.id = (
    select snapshot.id
    from patient_context_snapshots as snapshot
    where snapshot.patient_id = failed.patient_id
    order by snapshot.generated_at desc
    limit 1
  )
left join guideline_jobs as replacement
  on replacement.id = 'remediation:second-opinion:' || dead.id
where dead.queue_name = 'polaris-second-opinion'
  and dead.status = 'pending'
  and failed.type = 'second-opinion'
  and failed.status = 'failed'
  and failed.last_error like '%second_opinion_output_invalid:%'
  and latest_snapshot.input_hash = failed.context_hash
  and analysis.status = 'completed'
  and analysis.patient_id = failed.patient_id
  and analysis.context_hash = failed.context_hash
  and payment.payment_status = 'refunded'
  and not exists (
    select 1
    from second_opinion_reports as successful
    where successful.patient_id = failed.patient_id
      and successful.guideline_id = failed.guideline_id
      and successful.context_hash = failed.context_hash
      and successful.question_hash = failed.question_hash
      and successful.language = failed.language
      and successful.status = 'completed'
  )
  ${patientFilter}
order by ${priorityOrder(patientId)}failed.completed_at asc
limit ${boundedLimit(limit)};`;
}

function replacementJobId(deadLetterId) {
  return `remediation:second-opinion:${deadLetterId}`;
}

function replacementPaymentId(deadLetterId) {
  return `${replacementJobId(deadLetterId)}:payment`;
}

function parseJobPayload(value) {
  if (typeof value !== "string") return {};
  try {
    const parsed = JSON.parse(value);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function buildPrepareReplacementSql(candidate, adminUserId, now) {
  const jobId = replacementJobId(candidate.dead_letter_id);
  const paymentId = replacementPaymentId(candidate.dead_letter_id);
  const createdAt = timestampSeconds(now);
  const metadata = JSON.stringify({
    recoveryDeadLetterId: candidate.dead_letter_id,
    recoveryOriginalJobId: candidate.original_job_id,
  });
  return `insert into job_payment_records (
  id, user_id, service_type, job_id, payment_status, credits_charged,
  metadata, created_at, updated_at
) values (
  ${sqlText(paymentId)}, ${sqlText(candidate.payment_user_id)},
  'second_opinion', ${sqlText(jobId)}, 'free_admin', 0,
  ${sqlText(metadata)}, ${createdAt}, ${createdAt}
)
on conflict(id) do nothing;
insert into support_audit_entries (
  id, actor_id, patient_id, resource_type, resource_id, action, metadata,
  created_at
) values (
  ${sqlText(`audit:${jobId}`)}, ${sqlText(adminUserId)},
  ${sqlText(candidate.patient_id)}, 'second_opinion', ${sqlText(jobId)},
  'queued_second_opinion_admin_recovery', ${sqlText(metadata)}, ${createdAt}
)
on conflict(id) do nothing;`;
}

function buildDeadLetterStatusSql(deadLetterId, code, now) {
  return `update integration_dead_letters
set last_error = ${sqlText(code)}, updated_at = ${timestampSeconds(now)}
where id = ${sqlText(deadLetterId)} and status = 'pending';`;
}

function buildResolveDeadLetterSql(deadLetterId, adminUserId, now) {
  const timestamp = timestampSeconds(now);
  return `update integration_dead_letters
set status = 'resolved', acknowledged_by = ${sqlText(adminUserId)},
    acknowledged_at = ${timestamp}, updated_at = ${timestamp},
    last_error = 'second_opinion_recovery_completed'
where id = ${sqlText(deadLetterId)} and status = 'pending';`;
}

export async function runSecondOpinionRecovery(input) {
  const limit = boundedLimit(input.limit);
  const now = input.now ?? new Date();
  const [completable, candidates] = await Promise.all([
    input.db.query(
      buildSecondOpinionCompletionSql({ limit, patientId: input.patientId }),
    ),
    input.db.query(
      buildSecondOpinionCandidateSql({ limit, patientId: input.patientId }),
    ),
  ]);
  const report = {
    mode: input.write ? "write" : "dry-run",
    candidateCount: candidates.length,
    candidateIds: candidates.map((candidate) => candidate.dead_letter_id),
    completableCount: completable.length,
    scheduledCount: 0,
    resolvedCount: 0,
    failedCount: 0,
  };
  if (!input.write) return report;
  if (!input.adminUserId) {
    throw new Error("second_opinion_recovery_admin_required");
  }

  for (const completion of completable) {
    await input.db.query(
      buildResolveDeadLetterSql(
        completion.dead_letter_id,
        input.adminUserId,
        now,
      ),
    );
    report.resolvedCount += 1;
  }

  for (const candidate of candidates) {
    if (candidate.replacement_job_id) {
      const code =
        candidate.replacement_status === "failed"
          ? "second_opinion_recovery_generation_failed"
          : "second_opinion_recovery_queued";
      await input.db.query(
        buildDeadLetterStatusSql(candidate.dead_letter_id, code, now),
      );
      if (candidate.replacement_status === "failed") report.failedCount += 1;
      continue;
    }

    await input.db.query(
      buildPrepareReplacementSql(candidate, input.adminUserId, now),
    );
    const payload = parseJobPayload(candidate.job_payload);
    try {
      const scheduled = await input.scheduler.schedule({
        jobId: replacementJobId(candidate.dead_letter_id),
        patientId: candidate.patient_id,
        guidelineId: candidate.guideline_id,
        contextHash: candidate.context_hash,
        questions: Array.isArray(payload.questions) ? payload.questions : [],
        force: true,
        language: candidate.language ?? "en",
        recoveryDeadLetterId: candidate.dead_letter_id,
        recoveryOriginalJobId: candidate.original_job_id,
      });
      if (scheduled.jobId !== replacementJobId(candidate.dead_letter_id)) {
        throw new Error("second_opinion_recovery_job_id_mismatch");
      }
      await input.db.query(
        buildDeadLetterStatusSql(
          candidate.dead_letter_id,
          "second_opinion_recovery_queued",
          now,
        ),
      );
      report.scheduledCount += 1;
    } catch {
      await input.db.query(
        buildDeadLetterStatusSql(
          candidate.dead_letter_id,
          "second_opinion_recovery_generation_failed",
          now,
        ),
      );
      report.failedCount += 1;
    }
  }
  return report;
}

export async function runRunAllReadinessAudit(input) {
  const nowSeconds = timestampSeconds(input.now ?? new Date());
  const sevenDaysAgo = nowSeconds - 7 * 24 * 60 * 60;
  const fifteenMinutesAgo = nowSeconds - 15 * 60;
  const queries = [
    `with latest as (
  select snapshot.*
  from patient_context_snapshots as snapshot
  where snapshot.id = (
    select candidate.id
    from patient_context_snapshots as candidate
    where candidate.patient_id = snapshot.patient_id
    order by candidate.generated_at desc
    limit 1
  )
)
select
  count(*) as snapshot_count,
  sum(case when coalesce(trim(json_extract(metadata, '$.condition.label')), '') = ''
    then 1 else 0 end) as missing_count,
  sum(case when coalesce(trim(json_extract(metadata, '$.condition.label')), '') = ''
    and json_array_length(
      coalesce(json_extract(metadata, '$.conditionCandidates'), '[]')
    ) > 1 then 1 else 0 end) as ambiguous_count
from latest;`,
    `select
  count(*) as completed_count,
  sum(case when json_valid(result) and (
    (json_type(result) = 'array' and json_array_length(result) = 0)
    or (json_type(result, '$.recommendations') = 'array'
      and json_array_length(json_extract(result, '$.recommendations')) = 0)
  ) then 1 else 0 end) as empty_count,
  sum(case when json_extract(payload, '$.recommendationContractVersion') = 2
    then 1 else 0 end) as contract_v2_count,
  sum(case when coalesce(json_extract(payload, '$.recommendationContractVersion'), 1) <> 2
    then 1 else 0 end) as legacy_contract_count,
  case when count(*) = 0 then 0.0 else
    1.0 * sum(case when json_valid(result) and (
      (json_type(result) = 'array' and json_array_length(result) = 0)
      or (json_type(result, '$.recommendations') = 'array'
        and json_array_length(json_extract(result, '$.recommendations')) = 0)
    ) then 1 else 0 end) / count(*) end as empty_frequency
from guideline_jobs
where type = 'recommendation' and status = 'completed'
  and completed_at >= ${sevenDaysAgo};`,
    `select
  count(*) as active_count,
  sum(case when updated_at < ${fifteenMinutesAgo} then 1 else 0 end) as stuck_count,
  case when count(*) = 0 then 0.0 else
    1.0 * sum(case when updated_at < ${fifteenMinutesAgo} then 1 else 0 end)
      / count(*) end as stuck_rate
from run_all_runs
where status in ('planning', 'waiting_for_recommendation', 'dispatching', 'processing');`,
    `select
  orchestration_version,
  count(*) as terminal_count,
  sum(case when status in ('failed', 'partial_failed')
    and coalesce(last_error, '') not in (
      'no_recommendations', 'guideline_recommendation_not_applicable'
    ) then 1 else 0 end) as unexpected_failure_count,
  case when count(*) = 0 then 0.0 else
    1.0 * sum(case when status in ('failed', 'partial_failed')
      and coalesce(last_error, '') not in (
        'no_recommendations', 'guideline_recommendation_not_applicable'
      ) then 1 else 0 end) / count(*) end as unexpected_failure_rate
from run_all_runs
where status in ('completed', 'partial_failed', 'failed', 'canceled')
  and completed_at >= ${sevenDaysAgo}
group by orchestration_version
order by orchestration_version;`,
    `select
  (select count(*)
   from run_all_child_jobs as child
   join run_all_runs as run on run.id = child.run_id
   join job_payment_records as payment on payment.id = child.payment_record_id
   where run.status in ('completed', 'partial_failed', 'failed', 'canceled')
     and payment.payment_status in (
       'reserved', 'reserving', 'charging', 'refunding'
     )) as unsettled_count,
  (select count(*) from (
    select service_type, job_id
    from credit_transactions
    where type = 'usage'
    group by service_type, job_id
    having count(*) > 1
  )) as duplicate_charge_count;`,
  ];
  const [conditions, recommendations, activeRuns, failureRates, payments] =
    await Promise.all(queries.map((sql) => input.db.query(sql)));
  return {
    generatedAt: new Date(nowSeconds * 1000).toISOString(),
    conditions: conditions[0] ?? {},
    guidelineRecommendations: recommendations[0] ?? {},
    activeRuns: activeRuns[0] ?? {},
    unexpectedFailureRates: failureRates,
    paymentInvariants: payments[0] ?? {},
  };
}
