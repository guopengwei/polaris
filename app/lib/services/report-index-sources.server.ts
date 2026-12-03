import { type SQL, sql } from "drizzle-orm";
export const REPORT_FAMILIES = [
  "guideline",
  "trial-candidate",
  "second-opinion",
  "deep-search",
  "molecular-tumor-board",
] as const;

export type ReportFamily = (typeof REPORT_FAMILIES)[number];

export type ReportSource = {
  table: SQL;
  join?: SQL;
  generated: SQL;
  language: SQL;
  snapshot: SQL;
  pdfKey: SQL;
  error?: SQL;
};

export const reportSources: Record<ReportFamily, ReportSource> = {
  guideline: {
    table: sql`guideline_analysis_runs r`,
    generated: sql`r.generated_at`,
    language: sql`r.language`,
    snapshot: sql`r.snapshot_id`,
    pdfKey: sql`r.pdf_key`,
  },
  "trial-candidate": {
    table: sql`trial_matching_jobs r`,
    join: sql`LEFT JOIN trial_search_pdfs p ON p.id = r.id AND p.patient_id = r.patient_id AND p.prompt_version = r.prompt_version AND p.schema_version = r.schema_version`,
    generated: sql`coalesce(r.completed_at, r.created_at)`,
    language: sql`r.language`,
    snapshot: sql`r.snapshot_id`,
    pdfKey: sql`p.pdf_key`,
    error: sql`r.last_error`,
  },
  "second-opinion": {
    table: sql`second_opinion_reports r`,
    join: sql`LEFT JOIN guideline_analysis_runs g ON g.id = r.analysis_run_id AND g.patient_id = r.patient_id`,
    generated: sql`r.generated_at`,
    language: sql`r.language`,
    snapshot: sql`g.snapshot_id`,
    pdfKey: sql`r.pdf_key`,
  },
  "deep-search": {
    table: sql`deep_search_reports r`,
    generated: sql`coalesce(r.completed_at, r.created_at)`,
    language: sql`CASE WHEN json_valid(r.report_manifest) THEN coalesce(json_extract(r.report_manifest, '$.effectiveLanguage'), json_extract(r.report_manifest, '$.language')) END`,
    snapshot: sql`r.patient_snapshot_id`,
    pdfKey: sql`r.pdf_key`,
  },
  "molecular-tumor-board": {
    table: sql`molecular_tumor_board_reports r`,
    generated: sql`coalesce(r.completed_at, r.created_at)`,
    language: sql`r.language`,
    snapshot: sql`NULL`,
    pdfKey: sql`r.pdf_key`,
    error: sql`r.last_error`,
  },
};

// Older reports wrote Unix milliseconds to D1 columns declared in Unix seconds.
const earliestLegacyMillis = Date.UTC(2020, 0, 1);
const latestLegacyMillis = Date.UTC(2100, 0, 1);
const legacyMillisecondRange = sql.raw(
  `${earliestLegacyMillis} AND ${latestLegacyMillis}`,
);

export function reportSeconds(value: SQL) {
  return sql`CASE WHEN ${value} BETWEEN ${legacyMillisecondRange} THEN ${value} / 1000.0 ELSE ${value} END`;
}

export function reportDate(value: Date | number): Date {
  // Drizzle's timestamp decoder multiplies the stored value by 1,000.
  const stored = value instanceof Date ? value.getTime() / 1000 : value;
  return new Date(
    stored >= earliestLegacyMillis && stored <= latestLegacyMillis
      ? stored
      : Math.round(stored * 1000),
  );
}
