import { getWorkerDb } from "@workers/shared/database";
import { and, desc, eq } from "drizzle-orm";
import {
  clinicalTrialMatches,
  deepSearchReports,
  guidelineAnalysisRuns,
  llmJobs,
  molecularTumorBoardReports,
  secondOpinionReports,
  trialMatchingJobs,
  trialSearchPdfs,
} from "~/lib/database/schema";
import type { ReportPdfQueueMessage } from "~/lib/validations/report-pdf";

import {
  type LoadedReportData,
  type PdfWorkerEnv,
  PdfWorkerError,
} from "./types";
import { composeGuidelineMarkdown } from "./utils/guideline-markdown";
import { composeSecondOpinionMarkdown } from "./utils/second-opinion-markdown";

function toMarkdown(value: string | null | undefined): string {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim();
}

function assertCompletedStatus(
  reportType: ReportPdfQueueMessage["reportType"],
  reportId: string,
  status: string | null | undefined,
) {
  if (status === "completed") {
    return;
  }

  if (status === "failed") {
    throw new PdfWorkerError(
      `${reportType} report ${reportId} is failed and cannot be rendered`,
      false,
    );
  }

  throw new PdfWorkerError(
    `${reportType} report ${reportId} is not completed yet`,
    true,
  );
}

function assertMarkdownPresent(
  reportType: ReportPdfQueueMessage["reportType"],
  reportId: string,
  markdown: string,
) {
  if (markdown.length > 0) {
    return;
  }

  throw new PdfWorkerError(
    `${reportType} report ${reportId} has no renderable content`,
    false,
  );
}

async function loadGuidelineReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: guidelineAnalysisRuns.id,
      patientId: guidelineAnalysisRuns.patientId,
      status: guidelineAnalysisRuns.status,
      summary: guidelineAnalysisRuns.summary,
      analysis: guidelineAnalysisRuns.analysis,
      language: guidelineAnalysisRuns.language,
    })
    .from(guidelineAnalysisRuns)
    .where(
      and(
        eq(guidelineAnalysisRuns.id, message.reportId),
        eq(guidelineAnalysisRuns.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(
      `guideline report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("guideline", row.id, row.status);

  const markdown = composeGuidelineMarkdown({
    summary: toMarkdown(row.summary),
    analysis: toMarkdown(row.analysis),
  });

  assertMarkdownPresent("guideline", row.id, markdown);

  return {
    reportType: "guideline",
    reportId: row.id,
    patientId: row.patientId,
    language: row.language,
    title: "Guideline Analysis",
    markdown,
  };
}

async function loadSecondOpinionReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: secondOpinionReports.id,
      patientId: secondOpinionReports.patientId,
      status: secondOpinionReports.status,
      report: secondOpinionReports.report,
      language: secondOpinionReports.language,
    })
    .from(secondOpinionReports)
    .where(
      and(
        eq(secondOpinionReports.id, message.reportId),
        eq(secondOpinionReports.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(
      `second-opinion report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("second-opinion", row.id, row.status);

  const markdown = composeSecondOpinionMarkdown({
    report: toMarkdown(row.report),
  });
  assertMarkdownPresent("second-opinion", row.id, markdown);

  return {
    reportType: "second-opinion",
    reportId: row.id,
    patientId: row.patientId,
    language: row.language,
    title: "Second Opinion",
    markdown,
  };
}

async function loadDeepSearchReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: deepSearchReports.id,
      patientId: deepSearchReports.patientId,
      status: deepSearchReports.status,
      fullReport: deepSearchReports.fullReport,
    })
    .from(deepSearchReports)
    .where(
      and(
        eq(deepSearchReports.id, message.reportId),
        eq(deepSearchReports.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(
      `deep-search report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("deep-search", row.id, row.status);

  const markdown = toMarkdown(row.fullReport);
  assertMarkdownPresent("deep-search", row.id, markdown);

  return {
    reportType: "deep-search",
    reportId: row.id,
    patientId: row.patientId,
    language: message.language,
    title: "Deep Search Report",
    markdown,
  };
}

async function loadMtbReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: molecularTumorBoardReports.id,
      patientId: molecularTumorBoardReports.patientId,
      status: molecularTumorBoardReports.status,
      language: molecularTumorBoardReports.language,
      reportMarkdown: molecularTumorBoardReports.reportMarkdown,
    })
    .from(molecularTumorBoardReports)
    .where(
      and(
        eq(molecularTumorBoardReports.id, message.reportId),
        eq(molecularTumorBoardReports.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(`mtb report ${message.reportId} not found`, false);
  }

  assertCompletedStatus("mtb", row.id, row.status);

  const markdown = toMarkdown(row.reportMarkdown);
  assertMarkdownPresent("mtb", row.id, markdown);

  return {
    reportType: "mtb",
    reportId: row.id,
    patientId: row.patientId,
    language: row.language,
    title: "Molecular Tumor Board",
    markdown,
  };
}

async function loadPatientEducationReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);
  const row = await db
    .select({
      id: llmJobs.id,
      patientId: llmJobs.patientId,
      status: llmJobs.status,
      resultRef: llmJobs.resultRef,
    })
    .from(llmJobs)
    .where(
      and(
        eq(llmJobs.id, message.reportId),
        eq(llmJobs.patientId, message.patientId),
        eq(llmJobs.worker, "pro-reports"),
        eq(llmJobs.jobType, "patient_education"),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!row) {
    throw new PdfWorkerError(
      `patient-education report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("patient-education", row.id, row.status);

  if (!row.resultRef) {
    throw new PdfWorkerError(
      `patient-education report ${row.id} has no renderable content`,
      false,
    );
  }

  const object = await env.R2.get(row.resultRef);
  if (!object) {
    throw new PdfWorkerError(
      `patient-education report ${row.id} content is missing`,
      false,
    );
  }

  const markdown = toMarkdown(await object.text());
  assertMarkdownPresent("patient-education", row.id, markdown);

  return {
    reportType: "patient-education",
    reportId: row.id,
    patientId: row.patientId,
    language: message.language,
    title: "Patient Education Report",
    markdown,
  };
}

function parseStringArray(source: string | null): string[] {
  if (!source) {
    return [];
  }
  try {
    const parsed = JSON.parse(source) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((item): item is string => typeof item === "string");
    }
  } catch {
    // Ignore malformed legacy JSON strings.
  }
  return [];
}

async function loadTrialSearchReport(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  const db = getWorkerDb(env);

  const job = await db
    .select({
      id: trialMatchingJobs.id,
      patientId: trialMatchingJobs.patientId,
      status: trialMatchingJobs.status,
      contextHash: trialMatchingJobs.contextHash,
      matchCount: trialMatchingJobs.matchCount,
    })
    .from(trialMatchingJobs)
    .where(
      and(
        eq(trialMatchingJobs.id, message.reportId),
        eq(trialMatchingJobs.patientId, message.patientId),
      ),
    )
    .limit(1)
    .then((rows) => rows[0] ?? null);

  if (!job) {
    throw new PdfWorkerError(
      `trial-search report ${message.reportId} not found`,
      false,
    );
  }

  assertCompletedStatus("trial-search", job.id, job.status);

  const matches = await db
    .select({
      nctId: clinicalTrialMatches.nctId,
      trialTitle: clinicalTrialMatches.trialTitle,
      trialStatus: clinicalTrialMatches.trialStatus,
      location: clinicalTrialMatches.location,
      decision: clinicalTrialMatches.decision,
      rationale: clinicalTrialMatches.rationale,
      matchedCriteria: clinicalTrialMatches.matchedCriteria,
    })
    .from(clinicalTrialMatches)
    .where(
      and(
        eq(clinicalTrialMatches.patientId, job.patientId),
        eq(clinicalTrialMatches.contextHash, job.contextHash),
      ),
    )
    .orderBy(desc(clinicalTrialMatches.rankingScore));

  const sections = matches.map((match, index) => {
    const criteria = parseStringArray(match.matchedCriteria)
      .map((item) => `- ${item}`)
      .join("\n");

    const parts = [
      `## ${index + 1}. ${match.trialTitle}`,
      `NCT ID: ${match.nctId}`,
      `Status: ${match.trialStatus ?? "Unknown"}`,
      `Location: ${match.location ?? "Unknown"}`,
      `Decision: ${match.decision}`,
      `Rationale: ${match.rationale ?? "No rationale provided."}`,
    ];

    if (criteria) {
      parts.push(`Matched Criteria:\n${criteria}`);
    }

    return parts.join("\n\n");
  });

  const markdown = [
    "# Trial Matching Report",
    `Matched trials: ${job.matchCount}`,
    sections.length > 0
      ? sections.join("\n\n")
      : "No eligible trials were matched for the selected context.",
  ].join("\n\n");

  return {
    reportType: "trial-search",
    reportId: job.id,
    patientId: job.patientId,
    language: message.language,
    title: "Trial Matching Report",
    markdown,
    contextHash: job.contextHash,
    matchCount: job.matchCount,
  };
}

export async function loadReportData(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<LoadedReportData> {
  switch (message.reportType) {
    case "guideline":
      return loadGuidelineReport(env, message);
    case "second-opinion":
      return loadSecondOpinionReport(env, message);
    case "deep-search":
      return loadDeepSearchReport(env, message);
    case "mtb":
      return loadMtbReport(env, message);
    case "patient-education":
      return loadPatientEducationReport(env, message);
    case "trial-search":
      return loadTrialSearchReport(env, message);
    default:
      throw new PdfWorkerError(
        `Unsupported report type: ${message.reportType}`,
        false,
      );
  }
}

export async function persistPdfKey(
  env: PdfWorkerEnv,
  data: LoadedReportData,
  pdfKey: string,
): Promise<void> {
  const db = getWorkerDb(env);
  const now = new Date();

  switch (data.reportType) {
    case "guideline":
      await db
        .update(guidelineAnalysisRuns)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(guidelineAnalysisRuns.id, data.reportId),
            eq(guidelineAnalysisRuns.patientId, data.patientId),
          ),
        );
      return;
    case "second-opinion":
      await db
        .update(secondOpinionReports)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(secondOpinionReports.id, data.reportId),
            eq(secondOpinionReports.patientId, data.patientId),
          ),
        );
      return;
    case "deep-search":
      await db
        .update(deepSearchReports)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(deepSearchReports.id, data.reportId),
            eq(deepSearchReports.patientId, data.patientId),
          ),
        );
      return;
    case "mtb":
      await db
        .update(molecularTumorBoardReports)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(molecularTumorBoardReports.id, data.reportId),
            eq(molecularTumorBoardReports.patientId, data.patientId),
          ),
        );
      return;
    case "patient-education":
      await db
        .update(llmJobs)
        .set({ pdfKey, updatedAt: now })
        .where(
          and(
            eq(llmJobs.id, data.reportId),
            eq(llmJobs.patientId, data.patientId),
            eq(llmJobs.worker, "pro-reports"),
            eq(llmJobs.jobType, "patient_education"),
          ),
        );
      return;
    case "trial-search": {
      const contextHash = data.contextHash;
      if (!contextHash) {
        throw new PdfWorkerError(
          `trial-search report ${data.reportId} missing context hash`,
          false,
        );
      }

      await db
        .insert(trialSearchPdfs)
        .values({
          id: data.reportId,
          patientId: data.patientId,
          contextHash,
          pdfKey,
          matchCount: data.matchCount ?? 0,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: trialSearchPdfs.id,
          set: {
            patientId: data.patientId,
            contextHash,
            pdfKey,
            matchCount: data.matchCount ?? 0,
            createdAt: now,
          },
        });
      return;
    }
    default:
      throw new PdfWorkerError(
        `Unsupported report type: ${data.reportType}`,
        false,
      );
  }
}

export async function markPdfFailed(
  env: PdfWorkerEnv,
  message: ReportPdfQueueMessage,
): Promise<void> {
  const db = getWorkerDb(env);
  const now = new Date();

  switch (message.reportType) {
    case "guideline":
      await db
        .update(guidelineAnalysisRuns)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(guidelineAnalysisRuns.id, message.reportId),
            eq(guidelineAnalysisRuns.patientId, message.patientId),
          ),
        );
      return;
    case "second-opinion":
      await db
        .update(secondOpinionReports)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(secondOpinionReports.id, message.reportId),
            eq(secondOpinionReports.patientId, message.patientId),
          ),
        );
      return;
    case "deep-search":
      await db
        .update(deepSearchReports)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(deepSearchReports.id, message.reportId),
            eq(deepSearchReports.patientId, message.patientId),
          ),
        );
      return;
    case "mtb":
      await db
        .update(molecularTumorBoardReports)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(molecularTumorBoardReports.id, message.reportId),
            eq(molecularTumorBoardReports.patientId, message.patientId),
          ),
        );
      return;
    case "patient-education":
      await db
        .update(llmJobs)
        .set({ pdfKey: "failed", updatedAt: now })
        .where(
          and(
            eq(llmJobs.id, message.reportId),
            eq(llmJobs.patientId, message.patientId),
            eq(llmJobs.worker, "pro-reports"),
            eq(llmJobs.jobType, "patient_education"),
          ),
        );
      return;
    case "trial-search": {
      const job = await db
        .select({
          id: trialMatchingJobs.id,
          patientId: trialMatchingJobs.patientId,
          contextHash: trialMatchingJobs.contextHash,
          matchCount: trialMatchingJobs.matchCount,
        })
        .from(trialMatchingJobs)
        .where(
          and(
            eq(trialMatchingJobs.id, message.reportId),
            eq(trialMatchingJobs.patientId, message.patientId),
          ),
        )
        .limit(1)
        .then((rows) => rows[0] ?? null);

      if (!job) {
        return;
      }

      await db
        .insert(trialSearchPdfs)
        .values({
          id: job.id,
          patientId: job.patientId,
          contextHash: job.contextHash,
          pdfKey: "failed",
          matchCount: job.matchCount,
          createdAt: now,
        })
        .onConflictDoUpdate({
          target: trialSearchPdfs.id,
          set: {
            pdfKey: "failed",
            matchCount: job.matchCount,
            contextHash: job.contextHash,
            patientId: job.patientId,
            createdAt: now,
          },
        });
      return;
    }
    default:
      return;
  }
}
