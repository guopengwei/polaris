import type {
  GuidelineAnalysisAudience,
  GuidelineAnalysisPayload,
} from "@workers/guideline/types";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  type AnalysisReportCompatibility,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import { db } from "~/lib/database/db.server";
import { guidelineAnalysisRuns, guidelineJobs } from "~/lib/database/schema";
import { validateGuidelineAnalysisPayload } from "~/lib/guideline/report";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";
import { safeParseJson } from "~/lib/json";

// Legacy format (for backward compatibility)
export type GuidelineSections = {
  overallAssessment?: string;
  complianceScore?: number | null;
  recommendations?: string[];
  gaps?: string[];
  education?: string[];
};

export type GuidelineAnalysisView = {
  id: string;
  guidelineId: string;
  audience: GuidelineAnalysisAudience;
  contextHash: string;
  language: string;
  pdfKey: string | null;
  comprehensiveReport: GuidelineAnalysisPayload | null;
  executiveSummary: string | null;
  overallAssessment: string | null;
  complianceScore: number | null;
  status: string;
  currentStage: string | null;
  generatedAt: string | null;
  promptVersion?: number;
  schemaVersion?: number;
  compatibility?: AnalysisReportCompatibility;
  upgradeEligible?: boolean;
  reportManifest?: Record<string, unknown> | null;
};

export type GuidelineJobType = "recommendation" | "analysis";

export type GuidelineJobView = {
  id: string;
  type: GuidelineJobType;
  guidelineId: string | null;
  audience: GuidelineAnalysisAudience;
  contextHash: string | null;
  questionHash: string | null;
  language: string | null;
  status: "queued" | "processing" | "completed" | "failed";
  currentStage:
    | "initializing"
    | "loading_context"
    | "analyzing_compliance"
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
  audience?: GuidelineAnalysisAudience | "all";
};

export async function fetchGuidelineAnalyses(
  patientId: string,
  filters: GuidelineQueryFilters = {},
): Promise<GuidelineAnalysisView[]> {
  const language = filters.language;
  const audience = filters.audience ?? "patient";
  const whereClause = language
    ? and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        audience === "all"
          ? undefined
          : eq(guidelineAnalysisRuns.audience, audience),
        eq(
          sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : and(
        eq(guidelineAnalysisRuns.patientId, patientId),
        audience === "all"
          ? undefined
          : eq(guidelineAnalysisRuns.audience, audience),
      );

  const rows = await db
    .select()
    .from(guidelineAnalysisRuns)
    .where(whereClause)
    .orderBy(desc(guidelineAnalysisRuns.generatedAt));

  return rows.map((run) => {
    const comprehensiveReport = validateGuidelineAnalysisPayload(
      safeParseJson(run.analysis),
    );
    const status =
      run.status === "completed" && !comprehensiveReport
        ? "failed"
        : run.status;

    return {
      id: run.id,
      guidelineId: run.guidelineId,
      audience: run.audience,
      contextHash: run.contextHash,
      language: run.language ?? DEFAULT_LANGUAGE,
      pdfKey: run.pdfKey ?? null,
      comprehensiveReport,
      executiveSummary: comprehensiveReport?.executiveSummary ?? null,
      overallAssessment: comprehensiveReport?.overallAssessment ?? null,
      complianceScore: comprehensiveReport?.complianceScore ?? null,
      status,
      currentStage: run.currentStage,
      generatedAt: toIsoString(run.generatedAt),
      ...resolveAnalysisReportCompatibility("guideline", run),
      reportManifest: safeParseJson<Record<string, unknown>>(
        run.reportManifest,
      ),
    };
  });
}

export async function fetchGuidelineJobs(
  patientId: string,
  filters: GuidelineQueryFilters = {},
): Promise<GuidelineJobView[]> {
  const language = filters.language;
  const audience = filters.audience ?? "patient";
  const whereClause = language
    ? and(
        eq(guidelineJobs.patientId, patientId),
        audience === "all" ? undefined : eq(guidelineJobs.audience, audience),
        inArray(guidelineJobs.type, ["analysis", "recommendation"]),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : and(
        eq(guidelineJobs.patientId, patientId),
        audience === "all" ? undefined : eq(guidelineJobs.audience, audience),
        inArray(guidelineJobs.type, ["analysis", "recommendation"]),
      );

  const rows = await db
    .select({
      job: guidelineJobs,
      analysisStage: guidelineAnalysisRuns.currentStage,
      analysisStatus: guidelineAnalysisRuns.status,
      analysisGeneratedAt: guidelineAnalysisRuns.generatedAt,
      analysisUpdatedAt: guidelineAnalysisRuns.updatedAt,
      analysis: guidelineAnalysisRuns.analysis,
    })
    .from(guidelineJobs)
    .leftJoin(
      guidelineAnalysisRuns,
      and(
        eq(guidelineJobs.patientId, guidelineAnalysisRuns.patientId),
        eq(guidelineJobs.guidelineId, guidelineAnalysisRuns.guidelineId),
        eq(guidelineJobs.audience, guidelineAnalysisRuns.audience),
        eq(guidelineJobs.contextHash, guidelineAnalysisRuns.contextHash),
        eq(guidelineJobs.promptVersion, guidelineAnalysisRuns.promptVersion),
        eq(guidelineJobs.schemaVersion, guidelineAnalysisRuns.schemaVersion),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          sql<string>`coalesce(${guidelineAnalysisRuns.language}, ${DEFAULT_LANGUAGE})`,
        ),
      ),
    )
    .where(whereClause)
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(25);

  return rows.map((row) => {
    const jobStatus = row.job.status as GuidelineJobView["status"];
    const analysis = validateGuidelineAnalysisPayload(
      safeParseJson(row.analysis),
    );
    const result = safeParseJson(row.job.result);
    const resultAnalysis = extractAnalysisPayload(result);
    const analysisCompletedAt =
      row.analysisGeneratedAt ?? row.analysisUpdatedAt ?? null;
    const analysisCompletedAfterJob =
      row.job.type === "analysis" &&
      (jobStatus === "queued" || jobStatus === "processing") &&
      row.analysisStatus === "completed" &&
      analysis !== null &&
      analysisCompletedAt !== null &&
      analysisCompletedAt.getTime() >= row.job.queuedAt.getTime();
    const status = analysisCompletedAfterJob
      ? "completed"
      : row.job.type === "analysis" &&
          jobStatus === "completed" &&
          !analysis &&
          !resultAnalysis
        ? "failed"
        : jobStatus;
    const completedAt = analysisCompletedAfterJob
      ? (row.job.completedAt ?? analysisCompletedAt)
      : row.job.completedAt;

    return {
      id: row.job.id,
      type: row.job.type as GuidelineJobType,
      guidelineId: row.job.guidelineId,
      audience: row.job.audience,
      contextHash: row.job.contextHash,
      questionHash: row.job.questionHash,
      language: row.job.language,
      status,
      currentStage: (analysisCompletedAfterJob
        ? "completed"
        : analysis
          ? row.analysisStage
          : null) as GuidelineJobView["currentStage"],
      attempts: row.job.attempts ?? 0,
      maxAttempts: row.job.maxAttempts ?? 5,
      lastError: row.job.lastError,
      payload: safeParseJson<Record<string, unknown>>(row.job.payload),
      result,
      queuedAt: toIsoString(row.job.queuedAt) ?? new Date().toISOString(),
      startedAt: toIsoString(row.job.startedAt),
      completedAt: toIsoString(completedAt),
    };
  });
}

function extractAnalysisPayload(
  result: unknown,
): GuidelineAnalysisPayload | null {
  if (!isRecord(result)) return null;
  return validateGuidelineAnalysisPayload(
    "analysis" in result ? result.analysis : result,
  );
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toIsoString(value: Date | null) {
  if (!value) return null;
  return value.toISOString();
}
