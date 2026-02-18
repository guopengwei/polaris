// Import comprehensive report types from worker
import type { GuidelineAnalysisPayload } from "@workers/guideline/types";
import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  secondOpinionReports,
} from "~/lib/database/schema";
import { normalizeGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";

// Legacy format (for backward compatibility)
export type GuidelineSections = {
  overallAssessment?: string;
  complianceScore?: number;
  recommendations?: string[];
  gaps?: string[];
  education?: string[];
};

export type SecondOpinionView = {
  id: string;
  report: SecondOpinionPayload | null;
  questions: string[];
  generatedAt: string | null;
  language: string;
};

export type GuidelineAnalysisView = {
  id: string;
  guidelineId: string;
  contextHash: string;
  language: string;
  // New comprehensive format
  comprehensiveReport: GuidelineAnalysisPayload | null;
  // Quick access fields from the report
  executiveSummary: string | null;
  overallAssessment: string | null;
  complianceScore: number | null;
  // Metadata
  status: string;
  currentStage: string | null;
  generatedAt: string | null;
  secondOpinions: SecondOpinionView[];
};

export type GuidelineJobType = "recommendation" | "analysis" | "second-opinion";

export type GuidelineJobView = {
  id: string;
  type: GuidelineJobType;
  guidelineId: string | null;
  contextHash: string | null;
  questionHash: string | null;
  language: string | null;
  status: "queued" | "processing" | "completed" | "failed";
  currentStage:
    | "initializing"
    | "loading_context"
    | "analyzing_compliance"
    | "loading_analysis"
    | "generating_opinion"
    | "completed"
    | null;
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  payload: Record<string, unknown> | null;
  result: unknown;
  queuedAt: string;
  startedAt: string | null;
  completedAt: string | null;
};

type GuidelineQueryFilters = {
  language?: LanguageCode;
};

export async function fetchGuidelineAnalyses(
  patientId: string,
  filters: GuidelineQueryFilters = {},
): Promise<GuidelineAnalysisView[]> {
  const language = filters.language;
  const runWhere = language
    ? and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        eq(
          sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : eq(guidelineAnalysisRuns.patientId, patientId);
  const opinionWhere = language
    ? and(
        eq(secondOpinionReports.patientId, patientId),
        eq(
          sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : eq(secondOpinionReports.patientId, patientId);

  const [runs, opinions] = await Promise.all([
    db
      .select()
      .from(guidelineAnalysisRuns)
      .where(runWhere)
      .orderBy(desc(guidelineAnalysisRuns.generatedAt)),
    db
      .select()
      .from(secondOpinionReports)
      .where(opinionWhere)
      .orderBy(desc(secondOpinionReports.generatedAt)),
  ]);

  return runs.map((run) => {
    // Parse the comprehensive report from the 'analysis' field
    const comprehensiveReport = normalizeGuidelineAnalysisPayload(
      safeParseJson(run.analysis),
    );

    const relatedOpinions = opinions.filter(
      (op) => op.status === "completed" && op.analysisRunId === run.id,
    );

    return {
      id: run.id,
      guidelineId: run.guidelineId,
      contextHash: run.contextHash,
      language: run.language ?? DEFAULT_LANGUAGE,
      comprehensiveReport,
      executiveSummary: comprehensiveReport?.executiveSummary ?? null,
      overallAssessment: comprehensiveReport?.overallAssessment ?? null,
      complianceScore: comprehensiveReport?.complianceScore ?? null,
      status: run.status,
      currentStage: run.currentStage,
      generatedAt: toIsoString(run.generatedAt),
      secondOpinions: relatedOpinions.map((op) => ({
        id: op.id,
        report: safeParseJson<SecondOpinionPayload>(op.report),
        questions: safeParseJson<string[]>(op.questions) ?? [],
        generatedAt: toIsoString(op.generatedAt),
        language: op.language ?? DEFAULT_LANGUAGE,
      })),
    };
  });
}

export async function fetchGuidelineJobs(
  patientId: string,
  filters: GuidelineQueryFilters = {},
): Promise<GuidelineJobView[]> {
  const language = filters.language;
  const jobsWhere = language
    ? and(
        eq(guidelineJobs.patientId, patientId),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : eq(guidelineJobs.patientId, patientId);

  const rows = await db
    .select({
      job: guidelineJobs,
      analysisStage: guidelineAnalysisRuns.currentStage,
      opinionStage: secondOpinionReports.currentStage,
    })
    .from(guidelineJobs)
    .leftJoin(
      guidelineAnalysisRuns,
      and(
        eq(guidelineJobs.patientId, guidelineAnalysisRuns.patientId),
        eq(guidelineJobs.guidelineId, guidelineAnalysisRuns.guidelineId),
        eq(guidelineJobs.contextHash, guidelineAnalysisRuns.contextHash),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
        ),
      ),
    )
    .leftJoin(
      secondOpinionReports,
      and(
        eq(guidelineJobs.patientId, secondOpinionReports.patientId),
        eq(guidelineJobs.guidelineId, secondOpinionReports.guidelineId),
        eq(guidelineJobs.contextHash, secondOpinionReports.contextHash),
        eq(guidelineJobs.questionHash, secondOpinionReports.questionHash),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
        ),
      ),
    )
    .where(jobsWhere)
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(25);
  return rows.map((row) => {
    // Use opinionStage for second-opinion jobs, analysisStage for others
    const currentStage =
      row.job.type === "second-opinion" ? row.opinionStage : row.analysisStage;

    return {
      id: row.job.id,
      type: row.job.type as GuidelineJobType,
      guidelineId: row.job.guidelineId,
      contextHash: row.job.contextHash,
      questionHash: row.job.questionHash,
      language: row.job.language,
      status: row.job.status as GuidelineJobView["status"],
      currentStage: currentStage as GuidelineJobView["currentStage"],
      attempts: row.job.attempts ?? 0,
      maxAttempts: row.job.maxAttempts ?? 5,
      lastError: row.job.lastError,
      payload: safeParseJson<Record<string, unknown>>(row.job.payload),
      result: safeParseJson(row.job.result),
      queuedAt: toIsoString(row.job.queuedAt) ?? new Date().toISOString(),
      startedAt: toIsoString(row.job.startedAt),
      completedAt: toIsoString(row.job.completedAt),
    };
  });
}

function safeParseJson<T = unknown>(value: string | null): T | null {
  if (!value) return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function toIsoString(value: Date | null) {
  if (!value) return null;
  return value.toISOString();
}
