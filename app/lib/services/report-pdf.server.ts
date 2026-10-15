import { and, eq } from "drizzle-orm";
import { hasAuditedGrounding } from "~/lib/analysis-report/grounding-status";

import { analysisReportManifestV2Schema } from "~/lib/analysis-report/manifest";
import {
  type AnalysisReportCompatibility,
  type AnalysisReportEngine,
  getAnalysisReportVersions,
  isAnalysisReportV2Enabled,
  resolveAnalysisReportCompatibility,
} from "~/lib/analysis-report/versioning";
import type { ReportPdfType } from "~/lib/constants/report-pdf";
import { db } from "~/lib/database/db.server";
import {
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import {
  type ReportPdfState,
  resolveReportPdfState,
} from "~/lib/report-pdf/state";
import { reportPdfTypeSchema } from "~/lib/validations/report-pdf";

export type ReportPdfRecord = {
  reportType: ReportPdfType;
  reportId: string;
  patientId: string;
  pdfKey: string | null;
  state: ReportPdfState;
  fileName: string;
  updatedAt: string | null;
  analysisEngine: AnalysisReportEngine | null;
  compatibility: AnalysisReportCompatibility;
  promptVersion: number;
  schemaVersion: number;
  upgradeEligible: boolean;
  manifestValid: boolean;
  groundingAudited?: boolean;
};

const analysisEngineByReportType: Partial<
  Record<ReportPdfType, AnalysisReportEngine>
> = {
  guideline: "guideline",
  "second-opinion": "second_opinion",
  "deep-search": "deep_search",
  mtb: "molecular_tumor_board",
  "trial-search": "trial_matcher",
};

function buildVersionState(input: {
  reportType: ReportPdfType;
  promptVersion?: unknown;
  schemaVersion?: unknown;
  reportManifest?: string | null;
}) {
  const analysisEngine = analysisEngineByReportType[input.reportType] ?? null;
  if (!analysisEngine) {
    return {
      analysisEngine,
      compatibility: "current" as const,
      promptVersion: 1,
      schemaVersion: 1,
      upgradeEligible: false,
      manifestValid: true,
    };
  }
  const versions = resolveAnalysisReportCompatibility(analysisEngine, input);
  const parsedManifest = input.reportManifest
    ? analysisReportManifestV2Schema.safeParse(
        safeParseJson(input.reportManifest),
      )
    : null;
  return {
    analysisEngine,
    compatibility: versions.compatibility,
    promptVersion: versions.promptVersion,
    schemaVersion: versions.schemaVersion,
    upgradeEligible: versions.upgradeEligible,
    manifestValid:
      versions.compatibility !== "current" || parsedManifest?.success === true,
  };
}

function safeParseJson(value: string): unknown {
  try {
    return JSON.parse(value) as unknown;
  } catch {
    return null;
  }
}

export function getAnalysisReportDistributionBlock(
  record: ReportPdfRecord,
  env: object,
):
  | "report_upgrade_required"
  | "unsupported_report_version"
  | "invalid_report_manifest"
  | "unverified_report_evidence"
  | null {
  if (record.reportType === "mtb" && !record.groundingAudited)
    return "unverified_report_evidence";
  if (!record.analysisEngine) return null;
  if (record.compatibility === "unsupported") {
    return "unsupported_report_version";
  }
  if (record.analysisEngine === "deep_search") {
    return null;
  }
  if (record.compatibility === "current" && !record.manifestValid) {
    return "invalid_report_manifest";
  }
  if (
    record.compatibility === "legacy" &&
    isAnalysisReportV2Enabled(env, record.analysisEngine)
  ) {
    return "report_upgrade_required";
  }
  return null;
}

export function buildAnalysisReportDistributionError(
  record: ReportPdfRecord,
  error:
    | "report_upgrade_required"
    | "unsupported_report_version"
    | "invalid_report_manifest"
    | "unverified_report_evidence",
) {
  const engine = record.analysisEngine;
  const target = engine ? getAnalysisReportVersions(engine) : null;
  return {
    ok: false as const,
    error,
    code: error,
    artifactId: record.reportId,
    engine,
    promptVersion: record.promptVersion,
    schemaVersion: record.schemaVersion,
    targetPromptVersion: target?.promptVersion ?? record.promptVersion,
    targetSchemaVersion: target?.schemaVersion ?? record.schemaVersion,
    upgradeEligible:
      error === "report_upgrade_required" && record.upgradeEligible,
  };
}

const REPORT_FILE_PREFIX: Record<ReportPdfType, string> = {
  guideline: "guideline-analysis",
  "second-opinion": "second-opinion",
  "deep-search": "deep-search",
  mtb: "molecular-tumor-board",
  "trial-search": "trial-search",
  "patient-education": "patient-education",
};

function toIso(
  value: Date | string | number | null | undefined,
): string | null {
  if (value == null) return null;
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "number") return new Date(value).toISOString();
  if (typeof value === "string") {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : new Date(parsed).toISOString();
  }
  return null;
}

function sanitizeFileSegment(value: string): string {
  const cleaned = value
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-_.]+|[-_.]+$/g, "");

  return cleaned || "report";
}

export function buildReportPdfFileName(
  reportType: ReportPdfType,
  reportId: string,
): string {
  const prefix = REPORT_FILE_PREFIX[reportType];
  const idPart = sanitizeFileSegment(reportId).slice(0, 80);
  return `${prefix}-${idPart}.pdf`;
}

export function parseReportPdfType(
  reportType: string | null | undefined,
): ReportPdfType | null {
  const parsed = reportPdfTypeSchema.safeParse(reportType);
  return parsed.success ? parsed.data : null;
}

export function buildReportPdfPollSignature(record: ReportPdfRecord | null) {
  if (!record) {
    return "missing";
  }

  return [
    record.reportType,
    record.reportId,
    record.state,
    record.pdfKey ?? "",
    record.updatedAt ?? "",
  ].join("|");
}

export async function resolveReportPdfRecord(input: {
  reportType: ReportPdfType;
  reportId: string;
}): Promise<ReportPdfRecord | null> {
  const reportId = input.reportId.trim();
  if (!reportId) {
    return null;
  }

  switch (input.reportType) {
    case "guideline": {
      const row = await db.query.guidelineAnalysisRuns.findFirst({
        where: eq(guidelineAnalysisRuns.id, reportId),
        columns: {
          id: true,
          patientId: true,
          pdfKey: true,
          status: true,
          updatedAt: true,
          promptVersion: true,
          schemaVersion: true,
          reportManifest: true,
        },
      });

      if (!row) return null;
      return {
        reportType: input.reportType,
        reportId: row.id,
        patientId: row.patientId,
        pdfKey: row.pdfKey ?? null,
        state: resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }),
        fileName: buildReportPdfFileName(input.reportType, row.id),
        updatedAt: toIso(row.updatedAt),
        ...buildVersionState({ reportType: input.reportType, ...row }),
      };
    }
    case "second-opinion": {
      const row = await db.query.secondOpinionReports.findFirst({
        where: eq(secondOpinionReports.id, reportId),
        columns: {
          id: true,
          patientId: true,
          pdfKey: true,
          status: true,
          updatedAt: true,
          promptVersion: true,
          schemaVersion: true,
          reportManifest: true,
        },
      });

      if (!row) return null;
      return {
        reportType: input.reportType,
        reportId: row.id,
        patientId: row.patientId,
        pdfKey: row.pdfKey ?? null,
        state: resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }),
        fileName: buildReportPdfFileName(input.reportType, row.id),
        updatedAt: toIso(row.updatedAt),
        ...buildVersionState({ reportType: input.reportType, ...row }),
      };
    }
    case "deep-search": {
      const row = await db.query.deepSearchReports.findFirst({
        where: eq(deepSearchReports.id, reportId),
        columns: {
          id: true,
          patientId: true,
          pdfKey: true,
          status: true,
          updatedAt: true,
          promptVersion: true,
          schemaVersion: true,
          reportManifest: true,
        },
      });

      if (!row) return null;
      return {
        reportType: input.reportType,
        reportId: row.id,
        patientId: row.patientId,
        pdfKey: row.pdfKey ?? null,
        state: resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }),
        fileName: buildReportPdfFileName(input.reportType, row.id),
        updatedAt: toIso(row.updatedAt),
        ...buildVersionState({ reportType: input.reportType, ...row }),
      };
    }
    case "mtb": {
      const row = await db.query.molecularTumorBoardReports.findFirst({
        where: eq(molecularTumorBoardReports.id, reportId),
        columns: {
          id: true,
          patientId: true,
          pdfKey: true,
          status: true,
          updatedAt: true,
          promptVersion: true,
          schemaVersion: true,
          reportManifest: true,
          metadata: true,
        },
      });

      if (!row) return null;
      return {
        groundingAudited: hasAuditedGrounding(row.metadata),
        reportType: input.reportType,
        reportId: row.id,
        patientId: row.patientId,
        pdfKey: row.pdfKey ?? null,
        state: resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }),
        fileName: buildReportPdfFileName(input.reportType, row.id),
        updatedAt: toIso(row.updatedAt),
        ...buildVersionState({ reportType: input.reportType, ...row }),
      };
    }
    case "trial-search": {
      const job = await db.query.trialMatchingJobs.findFirst({
        where: eq(trialMatchingJobs.id, reportId),
        columns: {
          id: true,
          patientId: true,
          status: true,
          updatedAt: true,
          promptVersion: true,
          schemaVersion: true,
          reportManifest: true,
        },
      });

      if (!job) return null;

      const pdfRow = await db.query.trialSearchPdfs.findFirst({
        where: and(
          eq(trialSearchPdfs.id, reportId),
          eq(trialSearchPdfs.patientId, job.patientId),
          eq(trialSearchPdfs.promptVersion, job.promptVersion),
          eq(trialSearchPdfs.schemaVersion, job.schemaVersion),
        ),
        columns: {
          pdfKey: true,
          createdAt: true,
        },
      });

      return {
        reportType: input.reportType,
        reportId: job.id,
        patientId: job.patientId,
        pdfKey: pdfRow?.pdfKey ?? null,
        state: resolveReportPdfState({
          reportStatus: job.status,
          pdfKey: pdfRow?.pdfKey,
        }),
        fileName: buildReportPdfFileName(input.reportType, job.id),
        updatedAt: toIso(pdfRow?.createdAt ?? job.updatedAt),
        ...buildVersionState({ reportType: input.reportType, ...job }),
      };
    }
    case "patient-education": {
      const row = await db.query.llmJobs.findFirst({
        where: and(
          eq(llmJobs.id, reportId),
          eq(llmJobs.worker, "pro-reports"),
          eq(llmJobs.jobType, "patient_education"),
        ),
        columns: {
          id: true,
          patientId: true,
          pdfKey: true,
          status: true,
          updatedAt: true,
        },
      });

      if (!row) return null;
      return {
        reportType: input.reportType,
        reportId: row.id,
        patientId: row.patientId,
        pdfKey: row.pdfKey ?? null,
        state: resolveReportPdfState({
          reportStatus: row.status,
          pdfKey: row.pdfKey,
        }),
        fileName: buildReportPdfFileName(input.reportType, row.id),
        updatedAt: toIso(row.updatedAt),
        ...buildVersionState({ reportType: input.reportType }),
      };
    }
    default:
      return null;
  }
}
