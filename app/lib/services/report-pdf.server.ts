import { and, eq } from "drizzle-orm";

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
};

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
        },
      });

      if (!job) return null;

      const pdfRow = await db.query.trialSearchPdfs.findFirst({
        where: and(
          eq(trialSearchPdfs.id, reportId),
          eq(trialSearchPdfs.patientId, job.patientId),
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
      };
    }
    default:
      return null;
  }
}
