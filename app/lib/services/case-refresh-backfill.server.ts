import { getWorkerDb } from "@workers/shared/database";
import { and, eq, isNull, sql } from "drizzle-orm";
import { isAdminRole } from "~/lib/constants/roles";
import { sha256Hex } from "~/lib/crypto/hash";
import {
  analysisArtifactProvenance,
  caseRefreshHistoryInventory,
  caseRefreshMigrationCohorts,
  clinicalReviewTasks,
  patientAnalysisState,
  user,
} from "~/lib/database/schema";

type HistoryRow = {
  source_type: string;
  source_id: string;
  patient_id: string | null;
  report_family: string | null;
  artifact_id: string | null;
  snapshot_id: string | null;
  model: string | null;
  prompt_version: number | null;
  schema_version: number | null;
  pdf_key: string | null;
  source_status: string | null;
  sort_time: number;
};

type BackfillCursor = {
  sourceIndex: number;
  sourceId: string;
  upperBound: number;
  passRepresented: number;
  claimToken?: string;
  claimExpiresAt?: number;
};

const HISTORY_SOURCES = [
  `SELECT 'guideline_analysis_runs' source_type, id source_id, patient_id,
    'guideline_analysis' report_family, id artifact_id, snapshot_id,
    model, prompt_version, schema_version, pdf_key, status source_status,
    generated_at sort_time
   FROM guideline_analysis_runs`,
  `SELECT 'second_opinion_reports', id, patient_id, 'second_opinion', id,
    (SELECT snapshot_id FROM guideline_analysis_runs g
      WHERE g.id = second_opinion_reports.analysis_run_id),
    model, prompt_version, schema_version, pdf_key, status, generated_at
   FROM second_opinion_reports`,
  `SELECT 'trial_matching_jobs', id, patient_id,
    'trial_candidate_assessment', id, snapshot_id, 'legacy_unknown',
    prompt_version, schema_version,
    (SELECT pdf_key FROM trial_search_pdfs p WHERE p.id = trial_matching_jobs.id),
    status, coalesce(completed_at, created_at)
   FROM trial_matching_jobs`,
  `SELECT 'deep_search_reports', id, patient_id, 'deep_search', id,
    patient_snapshot_id, model, prompt_version, schema_version, pdf_key,
    status, coalesce(completed_at, created_at)
   FROM deep_search_reports`,
  `SELECT 'molecular_tumor_board_reports', id, patient_id,
    'molecular_tumor_board', id, NULL, agent, prompt_version, schema_version,
    pdf_key, status, coalesce(completed_at, created_at)
   FROM molecular_tumor_board_reports`,
  `SELECT 'llm_jobs_pro_reports', id, patient_id,
    CASE job_type
      WHEN 'patient_education' THEN 'patient_education'
      WHEN 'his_export' THEN 'his_export'
      ELSE NULL
    END,
    coalesce(result_ref, id), json_extract(payload, '$.snapshotId'),
    'legacy_unknown', prompt_version, schema_version, pdf_key, status,
    coalesce(completed_at, created_at)
   FROM llm_jobs
   WHERE worker = 'pro-reports'
     AND job_type IN ('patient_education', 'his_export')`,
  `SELECT 'llm_jobs', id, patient_id, NULL, NULL, NULL, NULL,
    prompt_version, schema_version, pdf_key, status, created_at
   FROM llm_jobs`,
  `SELECT 'guideline_jobs', id, patient_id, NULL, NULL, NULL, NULL,
    prompt_version, schema_version, pdf_key, status, created_at
   FROM guideline_jobs`,
  `SELECT 'run_all_runs', id, patient_id, NULL, NULL, patient_snapshot_id,
    NULL, NULL, NULL, NULL, status, created_at
   FROM run_all_runs`,
  `SELECT 'run_all_child_jobs', c.id, r.patient_id, NULL, NULL,
    r.patient_snapshot_id, NULL, NULL, NULL, NULL, c.status, c.created_at
   FROM run_all_child_jobs c INNER JOIN run_all_runs r ON r.id = c.run_id`,
  `SELECT 'clinical_rework_items', id, patient_id, NULL, artifact_id,
    original_snapshot_id, NULL, NULL, NULL, NULL, state, created_at
   FROM clinical_rework_items`,
  `SELECT 'job_payment_records', id, NULL, NULL, NULL, NULL, NULL,
    NULL, NULL, NULL, payment_status, created_at
   FROM job_payment_records`,
  `SELECT 'trial_search_pdfs', id, patient_id, NULL, id, NULL, NULL,
    prompt_version, schema_version, pdf_key, 'completed', created_at
   FROM trial_search_pdfs`,
] as const;

function parseCursor(
  value: string | null,
  highWaterMark: Date,
): BackfillCursor {
  if (value) {
    try {
      const parsed = JSON.parse(value) as Partial<BackfillCursor>;
      if (
        typeof parsed.sourceIndex === "number" &&
        Number.isInteger(parsed.sourceIndex) &&
        parsed.sourceIndex >= 0 &&
        parsed.sourceIndex < HISTORY_SOURCES.length &&
        typeof parsed.sourceId === "string" &&
        typeof parsed.upperBound === "number" &&
        typeof parsed.passRepresented === "number"
      ) {
        return parsed as BackfillCursor;
      }
    } catch {
      // Invalid cursors restart the idempotent scan.
    }
  }
  return {
    sourceIndex: 0,
    sourceId: "",
    upperBound: Math.floor(highWaterMark.getTime() / 1_000),
    passRepresented: 0,
  };
}

function isReportFamily(
  value: string | null,
): value is
  | "guideline_analysis"
  | "second_opinion"
  | "trial_candidate_assessment"
  | "deep_search"
  | "molecular_tumor_board"
  | "patient_education"
  | "his_export" {
  return (
    value === "guideline_analysis" ||
    value === "second_opinion" ||
    value === "trial_candidate_assessment" ||
    value === "deep_search" ||
    value === "molecular_tumor_board" ||
    value === "patient_education" ||
    value === "his_export"
  );
}

async function createLegacyProvenance(
  db: ReturnType<typeof getWorkerDb>,
  row: HistoryRow,
  now: Date,
): Promise<{ id: string; reviewBlocked: boolean } | null> {
  if (
    !row.patient_id ||
    !row.artifact_id ||
    !isReportFamily(row.report_family)
  ) {
    return null;
  }
  const provenanceId = await sha256Hex(
    `legacy-provenance:${row.source_type}:${row.artifact_id}`,
  );
  const generatedAt = new Date(row.sort_time * 1_000);
  await db
    .insert(analysisArtifactProvenance)
    .values({
      id: provenanceId,
      patientId: row.patient_id,
      reportFamily: row.report_family,
      artifactKind: row.source_type,
      artifactId: row.artifact_id,
      snapshotId: row.snapshot_id,
      releaseSetId: null,
      releaseContractId: null,
      model: row.model ?? "legacy_unknown",
      promptVersion: row.prompt_version ?? 1,
      schemaVersion: row.schema_version ?? 1,
      policyVersion: "legacy_unknown",
      resultValidatedAt: row.source_status === "completed" ? generatedAt : null,
      pdfValidatedAt: row.pdf_key ? generatedAt : null,
      generatedAt,
      createdAt: now,
    })
    .onConflictDoNothing();
  const provenance = await db.query.analysisArtifactProvenance.findFirst({
    columns: { id: true },
    where: and(
      eq(analysisArtifactProvenance.artifactKind, row.source_type),
      eq(analysisArtifactProvenance.artifactId, row.artifact_id),
    ),
  });
  if (!provenance) throw new Error("history_provenance_persistence_failed");
  const reviewBlocked = row.snapshot_id === null;
  if (reviewBlocked) {
    await db
      .insert(clinicalReviewTasks)
      .values({
        id: crypto.randomUUID(),
        patientId: row.patient_id,
        kind: "migration_ambiguity",
        status: "open",
        inputFingerprint: provenance.id,
        policyVersion: "legacy_unknown",
        evidenceReferences: JSON.stringify([
          { sourceType: row.source_type, sourceId: row.source_id },
        ]),
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing();
  }

  const state = await db.query.patientAnalysisState.findFirst({
    where: and(
      eq(patientAnalysisState.patientId, row.patient_id),
      eq(patientAnalysisState.reportFamily, row.report_family),
    ),
  });
  if (!state?.generatedAt || state.generatedAt <= generatedAt) {
    await db
      .insert(patientAnalysisState)
      .values({
        id: crypto.randomUUID(),
        patientId: row.patient_id,
        reportFamily: row.report_family,
        currentness: reviewBlocked ? "review_required" : "stale",
        artifactProvenanceId: provenance.id,
        artifactId: row.artifact_id,
        snapshotId: row.snapshot_id,
        reasonCode: reviewBlocked
          ? "migration_ambiguity"
          : "legacy_release_unknown",
        generatedAt,
        updatedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          patientAnalysisState.patientId,
          patientAnalysisState.reportFamily,
        ],
        set: {
          currentness: reviewBlocked ? "review_required" : "stale",
          artifactProvenanceId: provenance.id,
          artifactId: row.artifact_id,
          snapshotId: row.snapshot_id,
          releaseSetId: null,
          reasonCode: reviewBlocked
            ? "migration_ambiguity"
            : "legacy_release_unknown",
          generatedAt,
          revision: sql`${patientAnalysisState.revision} + 1`,
          updatedAt: now,
        },
      });
  }
  return { id: provenance.id, reviewBlocked };
}

export async function startCaseRefreshHistoryBackfill(input: {
  env: Env;
  adminUserId: string;
  reason: string;
}): Promise<{ cohortId: string }> {
  if (!input.reason.trim()) throw new Error("history_backfill_reason_required");
  const db = getWorkerDb(input.env);
  const admin = await db.query.user.findFirst({
    columns: { role: true },
    where: eq(user.id, input.adminUserId),
  });
  if (!admin || !isAdminRole(admin.role))
    throw new Response(null, { status: 403 });
  const now = new Date();
  const cohortId = crypto.randomUUID();
  await db.insert(caseRefreshMigrationCohorts).values({
    id: cohortId,
    status: "pending",
    phase: "inventory",
    adminUserId: input.adminUserId,
    reason: input.reason,
    highWaterMark: now,
    createdAt: now,
    updatedAt: now,
  });
  if (!input.env.CASE_REFRESH_QUEUE) {
    throw new Error("case_refresh_queue_missing");
  }
  await input.env.CASE_REFRESH_QUEUE.send({
    version: 1,
    type: "history_backfill",
    eventId: crypto.randomUUID(),
    cohortId,
    occurredAt: now.getTime(),
  });
  return { cohortId };
}

export async function runCaseRefreshHistoryBackfillBatch(input: {
  env: Env;
  cohortId: string;
  limit?: number;
  now?: Date;
}) {
  const db = getWorkerDb(input.env);
  const cohort = await db.query.caseRefreshMigrationCohorts.findFirst({
    where: eq(caseRefreshMigrationCohorts.id, input.cohortId),
  });
  if (!cohort || cohort.status === "completed") return null;
  const now = input.now ?? new Date();
  const limit = Math.max(1, Math.min(input.limit ?? 100, 250));
  const cursor = parseCursor(cohort.cursor, cohort.highWaterMark);
  const nowSeconds = Math.floor(now.getTime() / 1_000);
  if (cursor.claimExpiresAt && cursor.claimExpiresAt > nowSeconds) return null;
  const claimedCursor = JSON.stringify({
    ...cursor,
    claimToken: crypto.randomUUID(),
    claimExpiresAt: nowSeconds + 120,
  });
  const [claimed] = await db
    .update(caseRefreshMigrationCohorts)
    .set({ cursor: claimedCursor, updatedAt: now })
    .where(
      and(
        eq(caseRefreshMigrationCohorts.id, cohort.id),
        cohort.cursor === null
          ? isNull(caseRefreshMigrationCohorts.cursor)
          : eq(caseRefreshMigrationCohorts.cursor, cohort.cursor),
      ),
    )
    .returning({ id: caseRefreshMigrationCohorts.id });
  if (!claimed) return null;
  const sourceQuery = HISTORY_SOURCES[cursor.sourceIndex];
  if (!sourceQuery) throw new Error("history_backfill_source_unavailable");
  const response = await input.env.DB.prepare(
    `WITH history(
       source_type, source_id, patient_id, report_family, artifact_id,
       snapshot_id, model, prompt_version, schema_version, pdf_key,
       source_status, sort_time
     ) AS (${sourceQuery})
     SELECT * FROM history
     WHERE source_id > ? AND sort_time <= ?
     ORDER BY source_id
     LIMIT ?`,
  )
    .bind(cursor.sourceId, cursor.upperBound, limit)
    .all<HistoryRow>();
  let represented = 0;
  let reviewBlocked = 0;
  for (const row of response.results) {
    const provenance = await createLegacyProvenance(db, row, now);
    const disposition = provenance?.reviewBlocked
      ? "review_blocked"
      : "represented";
    const fingerprint = await sha256Hex(
      `${row.source_type}:${row.source_id}:${row.source_status ?? "unknown"}`,
    );
    const inserted = await db
      .insert(caseRefreshHistoryInventory)
      .values({
        id: crypto.randomUUID(),
        cohortId: cohort.id,
        sourceType: row.source_type,
        sourceId: row.source_id,
        patientId: row.patient_id,
        disposition,
        representationType: provenance
          ? "artifact_provenance"
          : "durable_history",
        representationId: provenance?.id ?? null,
        fingerprint,
        createdAt: now,
        updatedAt: now,
      })
      .onConflictDoNothing()
      .returning({ id: caseRefreshHistoryInventory.id });
    if (inserted.length > 0) {
      represented += 1;
      if (disposition === "review_blocked") reviewBlocked += 1;
    }
  }

  const reachedSourceEnd = response.results.length < limit;
  const reachedEnd =
    reachedSourceEnd && cursor.sourceIndex === HISTORY_SOURCES.length - 1;
  const passRepresented = cursor.passRepresented + represented;
  const nextZeroScans = reachedEnd
    ? passRepresented === 0
      ? cohort.consecutiveZeroScans + 1
      : 0
    : cohort.consecutiveZeroScans;
  const completed = reachedEnd && nextZeroScans >= 2;
  const nextCursor: BackfillCursor = reachedEnd
    ? {
        sourceIndex: 0,
        sourceId: "",
        upperBound: Math.floor(now.getTime() / 1_000),
        passRepresented: 0,
      }
    : reachedSourceEnd
      ? {
          sourceIndex: cursor.sourceIndex + 1,
          sourceId: "",
          upperBound: cursor.upperBound,
          passRepresented,
        }
      : {
          sourceIndex: cursor.sourceIndex,
          sourceId: response.results.at(-1)?.source_id ?? cursor.sourceId,
          upperBound: cursor.upperBound,
          passRepresented,
        };
  const [updated] = await db
    .update(caseRefreshMigrationCohorts)
    .set({
      status: completed ? "completed" : "processing",
      phase: completed ? "verify" : reachedEnd ? "delta" : cohort.phase,
      cursor: JSON.stringify(nextCursor),
      scannedCount: sql`${caseRefreshMigrationCohorts.scannedCount} + ${response.results.length}`,
      representedCount: sql`${caseRefreshMigrationCohorts.representedCount} + ${represented}`,
      reviewBlockedCount: sql`${caseRefreshMigrationCohorts.reviewBlockedCount} + ${reviewBlocked}`,
      consecutiveZeroScans: nextZeroScans,
      startedAt: cohort.startedAt ?? now,
      completedAt: completed ? now : null,
      updatedAt: now,
    })
    .where(
      and(
        eq(caseRefreshMigrationCohorts.id, cohort.id),
        eq(caseRefreshMigrationCohorts.cursor, claimedCursor),
      ),
    )
    .returning({ id: caseRefreshMigrationCohorts.id });
  if (!updated) throw new Error("history_backfill_claim_lost");
  return {
    cohortId: cohort.id,
    scanned: response.results.length,
    represented,
    reviewBlocked,
    completed,
  };
}
