// Import comprehensive report types from worker
import type { GuidelineAnalysisPayload } from "@workers/guideline/shared";
import type { SecondOpinionPayload } from "@workers/second-opinion/shared";
import { desc, eq } from "drizzle-orm";
import { db } from "~/lib/database/db.server";
import {
  guidelineAnalysisRuns,
  guidelineJobs,
  secondOpinionReports,
} from "~/lib/database/schema";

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
};

export type GuidelineAnalysisView = {
  id: string;
  guidelineId: string;
  contextHash: string;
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
  status: "queued" | "processing" | "completed" | "failed";
  attempts: number;
  maxAttempts: number;
  lastError: string | null;
  payload: Record<string, unknown> | null;
  result: unknown;
  queuedAt: string;
  startedAt: string | null;
  completedAt: string | null;
};

export async function fetchGuidelineAnalyses(
  patientId: string,
): Promise<GuidelineAnalysisView[]> {
  const [runs, opinions] = await Promise.all([
    db
      .select()
      .from(guidelineAnalysisRuns)
      .where(eq(guidelineAnalysisRuns.patientId, patientId))
      .orderBy(desc(guidelineAnalysisRuns.generatedAt)),
    db
      .select()
      .from(secondOpinionReports)
      .where(eq(secondOpinionReports.patientId, patientId))
      .orderBy(desc(secondOpinionReports.generatedAt)),
  ]);

  return runs.map((run) => {
    // Parse the comprehensive report from the 'analysis' field
    const comprehensiveReport = safeParseJson<GuidelineAnalysisPayload>(
      run.analysis,
    );

    const relatedOpinions = opinions.filter(
      (op) =>
        op.guidelineId === run.guidelineId &&
        op.contextHash === run.contextHash,
    );

    return {
      id: run.id,
      guidelineId: run.guidelineId,
      contextHash: run.contextHash,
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
      })),
    };
  });
}

export async function fetchGuidelineJobs(
  patientId: string,
): Promise<GuidelineJobView[]> {
  const rows = await db
    .select()
    .from(guidelineJobs)
    .where(eq(guidelineJobs.patientId, patientId))
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(25);
  return rows.map((row) => ({
    id: row.id,
    type: row.type as GuidelineJobType,
    guidelineId: row.guidelineId,
    contextHash: row.contextHash,
    questionHash: row.questionHash,
    status: row.status as GuidelineJobView["status"],
    attempts: row.attempts ?? 0,
    maxAttempts: row.maxAttempts ?? 5,
    lastError: row.lastError,
    payload: safeParseJson<Record<string, unknown>>(row.payload),
    result: safeParseJson(row.result),
    queuedAt: toIsoString(row.queuedAt) ?? new Date().toISOString(),
    startedAt: toIsoString(row.startedAt),
    completedAt: toIsoString(row.completedAt),
  }));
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
