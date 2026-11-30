import { getQueueBinding } from "@workers/shared/bindings";
import { getWorkerDb } from "@workers/shared/database";
import { enqueueReportPdfJob } from "@workers/shared/report-pdf";
import { and, eq, isNull, lt } from "drizzle-orm";
import type { ReportPdfType } from "~/lib/constants/report-pdf";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import { createLogger } from "~/lib/observability/logger";

type StaleReportPdf = {
  id: string;
  patientId: string;
  language: string;
  reportType: ReportPdfType;
};

type RecoveryDependencies = {
  loadCandidates: (env: Env, staleBefore: Date) => Promise<StaleReportPdf[]>;
  enqueue: typeof enqueueReportPdfJob;
};

const STALE_AFTER_MS = 30_000;
const RECOVERY_BATCH_SIZE = 25;

async function loadCandidates(
  env: Env,
  staleBefore: Date,
): Promise<StaleReportPdf[]> {
  const db = getWorkerDb(env);
  const candidates: StaleReportPdf[] = [];
  const guidelines = await db
    .select({
      id: guidelineAnalysisRuns.id,
      patientId: guidelineAnalysisRuns.patientId,
      language: guidelineAnalysisRuns.language,
    })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.status, "completed"),
        isNull(guidelineAnalysisRuns.pdfKey),
        lt(guidelineAnalysisRuns.updatedAt, staleBefore),
      ),
    )
    .limit(RECOVERY_BATCH_SIZE);
  candidates.push(
    ...guidelines.map((row) => ({ ...row, reportType: "guideline" as const })),
  );

  const secondOpinions = await db
    .select({
      id: secondOpinionReports.id,
      patientId: secondOpinionReports.patientId,
      language: secondOpinionReports.language,
    })
    .from(secondOpinionReports)
    .where(
      and(
        eq(secondOpinionReports.status, "completed"),
        isNull(secondOpinionReports.pdfKey),
        lt(secondOpinionReports.updatedAt, staleBefore),
      ),
    )
    .limit(RECOVERY_BATCH_SIZE);
  candidates.push(
    ...secondOpinions.map((row) => ({
      ...row,
      reportType: "second-opinion" as const,
    })),
  );

  const deepSearch = await db
    .select({
      id: deepSearchReports.id,
      patientId: deepSearchReports.patientId,
      metadata: deepSearchReports.metadata,
    })
    .from(deepSearchReports)
    .where(
      and(
        eq(deepSearchReports.status, "completed"),
        isNull(deepSearchReports.pdfKey),
        lt(deepSearchReports.updatedAt, staleBefore),
      ),
    )
    .limit(RECOVERY_BATCH_SIZE);
  candidates.push(
    ...deepSearch.map((row) => ({
      id: row.id,
      patientId: row.patientId,
      language: readLanguage(row.metadata),
      reportType: "deep-search" as const,
    })),
  );

  const tumorBoards = await db
    .select({
      id: molecularTumorBoardReports.id,
      patientId: molecularTumorBoardReports.patientId,
      language: molecularTumorBoardReports.language,
    })
    .from(molecularTumorBoardReports)
    .where(
      and(
        eq(molecularTumorBoardReports.status, "completed"),
        isNull(molecularTumorBoardReports.pdfKey),
        lt(molecularTumorBoardReports.updatedAt, staleBefore),
      ),
    )
    .limit(RECOVERY_BATCH_SIZE);
  candidates.push(
    ...tumorBoards.map((row) => ({ ...row, reportType: "mtb" as const })),
  );

  const patientEducation = await db
    .select({
      id: llmJobs.id,
      patientId: llmJobs.patientId,
      payload: llmJobs.payload,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.worker, "pro-reports"),
        eq(llmJobs.jobType, "patient_education"),
        eq(llmJobs.status, "completed"),
        isNull(llmJobs.pdfKey),
        lt(llmJobs.updatedAt, staleBefore),
      ),
    )
    .limit(RECOVERY_BATCH_SIZE);
  candidates.push(
    ...patientEducation.map((row) => ({
      id: row.id,
      patientId: row.patientId,
      language: readLanguage(row.payload),
      reportType: "patient-education" as const,
    })),
  );

  const trialSearch = await db
    .select({
      id: trialMatchingJobs.id,
      patientId: trialMatchingJobs.patientId,
      language: trialMatchingJobs.language,
    })
    .from(trialMatchingJobs)
    .leftJoin(trialSearchPdfs, eq(trialSearchPdfs.id, trialMatchingJobs.id))
    .where(
      and(
        eq(trialMatchingJobs.status, "completed"),
        isNull(trialSearchPdfs.id),
        lt(trialMatchingJobs.updatedAt, staleBefore),
      ),
    )
    .limit(RECOVERY_BATCH_SIZE);
  candidates.push(
    ...trialSearch.map((row) => ({
      ...row,
      reportType: "trial-search" as const,
    })),
  );

  return candidates;
}

function readLanguage(value: string | null): string {
  if (!value) return "en";
  try {
    const parsed = JSON.parse(value) as { language?: unknown };
    return typeof parsed.language === "string" ? parsed.language : "en";
  } catch {
    return "en";
  }
}

const defaultDependencies: RecoveryDependencies = {
  loadCandidates,
  enqueue: enqueueReportPdfJob,
};

export async function recoverStaleReportPdfs(
  env: Env,
  options: {
    now?: Date;
    dependencies?: RecoveryDependencies;
  } = {},
) {
  const dependencies = options.dependencies ?? defaultDependencies;
  const staleBefore = new Date(
    (options.now ?? new Date()).getTime() - STALE_AFTER_MS,
  );
  const candidates = await dependencies.loadCandidates(env, staleBefore);
  const queue = getQueueBinding(env, "pdf");
  const logger = createLogger("app", { task: "stale-report-pdf-repair" });
  let enqueued = 0;

  for (const candidate of candidates) {
    const accepted = await dependencies.enqueue({
      queue,
      logger,
      reportType: candidate.reportType,
      reportId: candidate.id,
      patientId: candidate.patientId,
      language: candidate.language,
      metadata: { source: "scheduled-stale-pdf-repair" },
    });
    if (accepted) enqueued += 1;
  }

  return {
    scanned: candidates.length,
    enqueued,
    failed: candidates.length - enqueued,
  };
}

export const recoverStaleGuidelinePdfs = recoverStaleReportPdfs;
