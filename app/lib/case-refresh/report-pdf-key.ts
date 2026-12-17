import { type SQLWrapper, sql } from "drizzle-orm";

/** The PDF belongs to the immutable report selected by this execution. */
export function caseRefreshReportPdfKey(
  workType: SQLWrapper,
  jobId: SQLWrapper,
) {
  return sql<string | null>`CASE ${workType}
    WHEN 'trial_candidate_assessment' THEN (SELECT p.pdf_key FROM trial_search_pdfs p WHERE p.id = ${jobId})
    WHEN 'guideline_analysis' THEN (SELECT r.pdf_key FROM guideline_jobs j JOIN guideline_analysis_runs r ON r.id = j.result_id WHERE j.id = ${jobId})
    WHEN 'second_opinion' THEN (SELECT r.pdf_key FROM guideline_jobs j JOIN second_opinion_reports r ON r.id = j.result_id WHERE j.id = ${jobId})
    WHEN 'molecular_tumor_board' THEN (SELECT r.pdf_key FROM molecular_tumor_board_reports r WHERE r.id = ${jobId})
  END`;
}
