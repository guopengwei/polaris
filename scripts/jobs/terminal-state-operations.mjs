function escapeSqlLiteral(value) {
  return String(value).replaceAll("'", "''");
}

export async function reconcileTerminalJobStates({
  db,
  write = false,
  limit = 100,
  now = new Date(),
}) {
  const boundedLimit = Math.max(1, Math.min(Number(limit) || 100, 100));
  const candidates = await db.query(`
    SELECT g.id AS job_id, g.type AS job_type, r.id AS result_id
    FROM guideline_jobs g
    JOIN guideline_analysis_runs r ON r.id = g.result_id
    WHERE g.status IN ('queued', 'processing')
      AND r.status = 'completed'
    ORDER BY g.updated_at ASC
    LIMIT ${boundedLimit}
  `);

  let reconciled = 0;
  if (write) {
    const nowSeconds = Math.floor(now.getTime() / 1000);
    for (const candidate of candidates) {
      const jobId = escapeSqlLiteral(candidate.job_id);
      const result = await db.query(`
        UPDATE guideline_jobs
        SET status = 'completed',
            completed_at = COALESCE(completed_at, ${nowSeconds}),
            last_error = NULL,
            updated_at = ${nowSeconds}
        WHERE id = '${jobId}'
          AND status IN ('queued', 'processing')
          AND EXISTS (
            SELECT 1
            FROM guideline_analysis_runs r
            WHERE r.id = guideline_jobs.result_id
              AND r.status = 'completed'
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
    reconciled,
  };
}
