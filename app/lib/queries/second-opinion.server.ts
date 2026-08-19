import { normalizeSecondOpinionPayload } from "@workers/second-opinion/serialize";
import type { SecondOpinionPayload } from "@workers/second-opinion/types";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import {
  type AnalysisReportGroundingSidecar,
  parseAnalysisReportGroundingSidecar,
} from "~/lib/analysis-report/grounding-sidecar";
import {
  type AnalysisReportCompatibility,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import { db } from "~/lib/database/db.server";
import {
  guidelineJobs,
  secondOpinionReports,
  userGuidelineSelections,
} from "~/lib/database/schema";
import { DEFAULT_LANGUAGE } from "~/lib/i18n/config";
import type { LanguageCode } from "~/lib/i18n/types";

export type SecondOpinionReportView =
  Partial<AnalysisReportGroundingSidecar> & {
    id: string;
    patientId: string;
    guidelineId: string;
    contextHash: string;
    questionHash: string;
    language: string;
    pdfKey: string | null;
    report: SecondOpinionPayload | null;
    questions: string[];
    status: "pending" | "completed" | "failed";
    currentStage: string | null;
    generatedAt: string | null;
    promptVersion?: number;
    schemaVersion?: number;
    compatibility?: AnalysisReportCompatibility;
    upgradeEligible?: boolean;
    reportManifest?: Record<string, unknown> | null;
  };

export type SecondOpinionJobView = {
  id: string;
  guidelineId: string | null;
  contextHash: string | null;
  questionHash: string | null;
  language: string | null;
  status: "queued" | "processing" | "completed" | "failed";
  currentStage:
    | "initializing"
    | "loading_context"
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

type SecondOpinionQueryFilters = {
  language?: LanguageCode;
  includeCandidAssessment?: boolean;
  statuses?: SecondOpinionReportView["status"][];
};

export async function fetchSecondOpinionReports(
  patientId: string,
  filters: SecondOpinionQueryFilters = {},
): Promise<SecondOpinionReportView[]> {
  const language = filters.language;
  const includeCandidAssessment = filters.includeCandidAssessment === true;
  const statuses: SecondOpinionReportView["status"][] =
    filters.statuses && filters.statuses.length > 0
      ? filters.statuses
      : ["completed"];
  const patientFilter = eq(secondOpinionReports.patientId, patientId);
  const languageFilter = language
    ? eq(
        sql<string>`coalesce(${secondOpinionReports.language}, ${DEFAULT_LANGUAGE})`,
        language,
      )
    : undefined;
  const [singleStatus] = statuses;
  const statusFilter =
    statuses.length === 1 && singleStatus
      ? eq(secondOpinionReports.status, singleStatus)
      : inArray(secondOpinionReports.status, statuses);
  const whereClause = and(
    patientFilter,
    statusFilter,
    ...(languageFilter ? [languageFilter] : []),
  );

  const rows = await db
    .select()
    .from(secondOpinionReports)
    .where(whereClause)
    .orderBy(desc(secondOpinionReports.generatedAt));

  return rows.map((row) => {
    const report = normalizeSecondOpinionPayload(safeParseJson(row.report));
    const status =
      row.status === "completed" && !report
        ? "failed"
        : (row.status as SecondOpinionReportView["status"]);
    const metadata = safeParseJson<Record<string, unknown>>(row.metadata);

    return {
      id: row.id,
      patientId: row.patientId,
      guidelineId: row.guidelineId,
      contextHash: row.contextHash,
      questionHash: row.questionHash,
      language: row.language ?? DEFAULT_LANGUAGE,
      pdfKey: row.pdfKey ?? null,
      report: includeCandidAssessment ? report : redactReport(report),
      questions: safeParseJson<string[]>(row.questions) ?? [],
      status,
      currentStage: row.currentStage,
      ...resolveAnalysisReportCompatibility("second_opinion", row),
      reportManifest: safeParseJson<Record<string, unknown>>(
        row.reportManifest,
      ),
      ...parseAnalysisReportGroundingSidecar(metadata),
      generatedAt: toIsoString(row.generatedAt),
    };
  });
}

export async function fetchSecondOpinionJobs(
  patientId: string,
  filters: SecondOpinionQueryFilters = {},
): Promise<SecondOpinionJobView[]> {
  const language = filters.language;
  const includeCandidAssessment = filters.includeCandidAssessment === true;
  const whereClause = language
    ? and(
        eq(guidelineJobs.type, "second-opinion"),
        eq(guidelineJobs.patientId, patientId),
        eq(
          sql<string>`coalesce(${guidelineJobs.language}, ${DEFAULT_LANGUAGE})`,
          language,
        ),
      )
    : and(
        eq(guidelineJobs.type, "second-opinion"),
        eq(guidelineJobs.patientId, patientId),
      );

  const rows = await db
    .select({
      job: guidelineJobs,
      opinionStage: secondOpinionReports.currentStage,
      opinionStatus: secondOpinionReports.status,
      opinionGeneratedAt: secondOpinionReports.generatedAt,
      opinionUpdatedAt: secondOpinionReports.updatedAt,
      opinionReport: secondOpinionReports.report,
    })
    .from(guidelineJobs)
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
    .where(whereClause)
    .orderBy(desc(guidelineJobs.queuedAt))
    .limit(25);

  return rows.map((row) => {
    const parsedResult = safeParseJson(row.job.result);
    const jobStatus = row.job.status as SecondOpinionJobView["status"];
    const opinionReport = normalizeSecondOpinionPayload(
      safeParseJson(row.opinionReport),
    );
    const jobReport = extractReportPayload(parsedResult);
    const opinionCompletedAt =
      row.opinionGeneratedAt ?? row.opinionUpdatedAt ?? null;
    const opinionCompletedAfterJob =
      (jobStatus === "queued" || jobStatus === "processing") &&
      row.opinionStatus === "completed" &&
      opinionReport !== null &&
      opinionCompletedAt !== null &&
      opinionCompletedAt.getTime() >= row.job.queuedAt.getTime();
    const status = opinionCompletedAfterJob
      ? "completed"
      : jobStatus === "completed" && !jobReport && !opinionReport
        ? "failed"
        : jobStatus;
    const completedAt = opinionCompletedAfterJob
      ? (row.job.completedAt ?? opinionCompletedAt)
      : row.job.completedAt;

    return {
      id: row.job.id,
      guidelineId: row.job.guidelineId,
      contextHash: row.job.contextHash,
      questionHash: row.job.questionHash,
      language: row.job.language,
      status,
      currentStage: (opinionCompletedAfterJob
        ? "completed"
        : opinionReport
          ? row.opinionStage
          : null) as SecondOpinionJobView["currentStage"],
      attempts: row.job.attempts ?? 0,
      maxAttempts: row.job.maxAttempts ?? 5,
      lastError: row.job.lastError,
      payload: safeParseJson<Record<string, unknown>>(row.job.payload),
      result: includeCandidAssessment
        ? parsedResult
        : redactResultPayload(parsedResult),
      queuedAt: toIsoString(row.job.queuedAt) ?? new Date().toISOString(),
      startedAt: toIsoString(row.job.startedAt),
      completedAt: toIsoString(completedAt),
    };
  });
}

export async function fetchSelectedGuidelineId(
  patientId: string,
): Promise<string | null> {
  const row = await db
    .select({
      selectedGuidelineId: userGuidelineSelections.selectedGuidelineId,
    })
    .from(userGuidelineSelections)
    .where(eq(userGuidelineSelections.patientId, patientId))
    .limit(1)
    .then((rows) => rows[0] ?? null);
  return row?.selectedGuidelineId ?? null;
}

function safeParseJson<T = unknown>(value: string | null): T | null {
  if (!value) return null;

  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
}

function redactReport(
  report: SecondOpinionPayload | null,
): SecondOpinionPayload | null {
  if (!report) return null;
  return { ...report, candidAssessment: "" };
}

function extractReportPayload(result: unknown): SecondOpinionPayload | null {
  if (!isRecord(result)) return null;
  return normalizeSecondOpinionPayload(
    "report" in result ? result.report : result,
  );
}

function redactResultPayload(result: unknown): unknown {
  if (!isRecord(result)) return result;

  if ("candidAssessment" in result) {
    return { ...result, candidAssessment: "" };
  }

  if ("report" in result && isRecord(result.report)) {
    const report = result.report as Record<string, unknown>;
    if ("candidAssessment" in report) {
      return {
        ...result,
        report: {
          ...report,
          candidAssessment: "",
        },
      };
    }
  }

  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function toIsoString(value: Date | null) {
  if (!value) return null;
  return value.toISOString();
}
