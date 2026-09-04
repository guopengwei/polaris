function escapeSqlLiteral(value) {
  return String(value).replaceAll("'", "''");
}

export async function reconcileTerminalJobStates({
  db,
  write = false,
  limit = 100,
  now = new Date(),
  worker = undefined,
  jobId = undefined,
}) {
  const boundedLimit = Math.max(1, Math.min(Number(limit) || 100, 100));
  const workerFilter = worker
    ? `AND audit.worker = '${escapeSqlLiteral(worker)}'`
    : "";
  const jobFilter = jobId
    ? `AND audit.job_id = '${escapeSqlLiteral(jobId)}'`
    : "";
  const candidates = await db.query(`
    SELECT * FROM (
      SELECT 'owner_completed_family_active' AS finding_kind,
        'guideline' AS worker, g.id AS job_id, g.type AS job_type,
        r.id AS result_id, NULL AS payment_status
      FROM guideline_jobs g
      JOIN guideline_analysis_runs r ON r.id = g.result_id
      WHERE g.status IN ('queued', 'processing') AND r.status = 'completed'
      UNION ALL
      SELECT 'owner_completed_family_active' AS finding_kind,
        'second-opinion' AS worker, g.id AS job_id, g.type AS job_type,
        r.id AS result_id, NULL AS payment_status
      FROM guideline_jobs g
      JOIN second_opinion_reports r ON r.id = g.result_id
      WHERE g.type = 'second-opinion'
        AND g.status IN ('queued', 'processing', 'failed')
        AND r.status = 'completed'
      UNION ALL
      SELECT 'canonical_failed_owner_active', l.worker, l.id, l.job_type,
        l.result_ref, p.payment_status
      FROM llm_jobs l
      LEFT JOIN job_payment_records p ON p.job_id = l.id
      WHERE l.status = 'failed' AND (
        (l.worker = 'guideline' AND EXISTS (
          SELECT 1 FROM guideline_jobs o WHERE o.id = COALESCE(l.legacy_job_id, l.id)
            AND o.status IN ('queued', 'processing')
        )) OR
        (l.worker = 'trial-matcher' AND EXISTS (
          SELECT 1 FROM trial_matching_jobs o WHERE o.id = COALESCE(l.legacy_job_id, l.id)
            AND o.status IN ('pending', 'queued', 'processing')
        ))
      )
      UNION ALL
      SELECT 'terminal_payment_unsettled', l.worker, l.id, l.job_type,
        l.result_ref, p.payment_status
      FROM llm_jobs l JOIN job_payment_records p ON p.job_id = l.id
      WHERE l.status IN ('completed', 'failed')
        AND p.payment_status IN ('reserved', 'free_trial', 'charging', 'refunding')
      UNION ALL
      SELECT 'stale_document_enqueued', 'document', d.id, d.job_type,
        NULL, p.payment_status
      FROM document_processing_jobs d
      LEFT JOIN job_payment_records p ON p.job_id = d.id
      WHERE d.status IN ('queued', 'processing')
        AND d.queue_enqueued_at IS NOT NULL
        AND d.updated_at < unixepoch('now', '-30 minutes')
      UNION ALL
      SELECT 'professional_completed_refunded', l.worker, l.id, l.job_type,
        l.result_ref, p.payment_status
      FROM llm_jobs l JOIN job_payment_records p ON p.job_id = l.id
      WHERE l.worker = 'pro-reports' AND l.status = 'completed'
        AND p.payment_status = 'refunded'
    ) audit
    WHERE 1 = 1 ${workerFilter} ${jobFilter}
    ORDER BY audit.job_id ASC
    LIMIT ${boundedLimit}
  `);

  let reconciled = 0;
  if (write) {
    const nowSeconds = Math.floor(now.getTime() / 1000);
    for (const candidate of candidates.filter(
      (row) =>
        !row.finding_kind ||
        row.finding_kind === "owner_completed_family_active",
    )) {
      const jobId = escapeSqlLiteral(candidate.job_id);
      const result = await db.query(`
        UPDATE guideline_jobs
        SET status = 'completed',
            completed_at = COALESCE(completed_at, ${nowSeconds}),
            last_error = NULL,
            updated_at = ${nowSeconds}
        WHERE id = '${jobId}'
          AND status IN ('queued', 'processing', 'failed')
          AND (
            (
              type = 'analysis'
              AND EXISTS (
                SELECT 1
                FROM guideline_analysis_runs r
                WHERE r.id = guideline_jobs.result_id
                  AND r.status = 'completed'
              )
            ) OR (
              type = 'second-opinion'
              AND EXISTS (
                SELECT 1
                FROM second_opinion_reports r
                WHERE r.id = guideline_jobs.result_id
                  AND r.status = 'completed'
              )
            )
          )
        RETURNING id
      `);
      if (result.length > 0) reconciled += 1;
    }
  }

  return {
    mode: write ? "write" : "dry-run",
    candidates: candidates.map((candidate) => ({
      jobId: candidate.job_id,
      jobType: candidate.job_type,
      resultId: candidate.result_id,
    })),
    findings: candidates.map((candidate) => ({
      kind: candidate.finding_kind ?? "owner_completed_family_active",
      worker: candidate.worker ?? "guideline",
      jobId: candidate.job_id,
      jobType: candidate.job_type,
      resultId: candidate.result_id,
      paymentStatus: candidate.payment_status ?? null,
      actionable: candidate.finding_kind !== "professional_completed_refunded",
    })),
    reconciled,
  };
}
